"""What every demo function shares: headers, the visitor's address, the key it may use, the llm_call log, JSON I/O."""
import hashlib
import hmac
import json
import logging
import os
from datetime import date

from .quota import CapReached, KeyPool, WindowClosed, client_allowed

logger = logging.getLogger("api")

MSG_CAPPED = "The free demo used its quota for today. Try again tomorrow, or use your own key."
MSG_WINDOW = "The site's free keys have ended. Use your own key to run this live."
MSG_FAILED = "Gemini did not answer. Showing the saved example instead."
MSG_CLIENT = "You used today's free runs. Try again tomorrow, or use your own key."
MSG_UNAVAILABLE = "The free demo is not available right now. Use your own key, or read the saved example."


class Refused(Exception):
    """A request the function answers with `status` and `payload` instead of calling the model."""

    def __init__(self, status: int, payload: dict):
        super().__init__(status)
        self.status, self.payload = status, payload


def header(headers: dict, name: str) -> str | None:
    for k, v in headers.items():
        if k.lower() == name.lower():
            return v
    return None


def client_of(headers: dict) -> str:
    """The visitor's address as Vercel reports it (first hop of x-forwarded-for)."""
    return (header(headers, "x-forwarded-for") or "unknown").split(",")[0].strip() or "unknown"


class MissingSecret(Exception):
    """CLIENT_HASH_SECRET is not set, so a visitor's address cannot be hashed."""


def client_id(headers: dict, secret: str | None = None) -> str:
    """The visitor's address as a keyed hash (first 16 hex characters): the only form of it that reaches Redis."""
    secret = os.environ.get("CLIENT_HASH_SECRET", "") if secret is None else secret
    if not secret:
        raise MissingSecret
    return hmac.new(secret.encode(), client_of(headers).encode(), hashlib.sha256).hexdigest()[:16]


def take_key(headers: dict, pool: KeyPool | None, client_cap: int) -> tuple[str, int | str]:
    """(key, source): the visitor's own key, or a site key counted against the visitor's and the key's daily caps."""
    own = (header(headers, "X-Gemini-Key") or "").strip()
    if own:
        return own, "own"
    if pool is None:
        raise Refused(503, {"error": MSG_UNAVAILABLE})
    try:
        if pool.until is not None and pool.today() > pool.until:
            raise WindowClosed
        if not client_allowed(pool.store, pool.name, client_id(headers), client_cap, pool.today()):
            raise Refused(429, {"error": MSG_CLIENT})
        index, key = pool.take()
    except CapReached:
        raise Refused(429, {"error": MSG_CAPPED})
    except WindowClosed:
        raise Refused(403, {"error": MSG_WINDOW})
    except MissingSecret:
        logger.error("CLIENT_HASH_SECRET is not set")
        raise Refused(503, {"error": MSG_UNAVAILABLE})
    except Refused:
        raise
    except Exception as e:  # the counter store is down: refuse rather than spend keys uncounted
        logger.error("quota store failed: %s", type(e).__name__)
        raise Refused(503, {"error": MSG_UNAVAILABLE})
    return key, index


def log_call(model: str, purpose: str, status: str, key, chars: int, ms: int) -> None:
    """One llm_call event; never the key itself or the text."""
    logger.info(json.dumps({"kind": "llm_call", "model": model, "purpose": purpose, "status": status,
                            "key": key, "input_chars": chars, "ms": ms}))


def store_from_env():
    """The Upstash client, or None when the counter store is not configured."""
    # the Vercel marketplace integration may inject KV_REST_API_* instead of UPSTASH_REDIS_REST_*
    url = os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN")
    if not url or not token:
        return None
    from upstash_redis import Redis
    return Redis(url=url, token=token)


def pool_from_env(name: str, cap_env: str, cap_default: int) -> KeyPool | None:
    """None when the counter store or the keys are not configured: only visitors' own keys work then."""
    keys = [os.environ.get("GEMINI_API_KEY", ""), os.environ.get("GEMINI_API_KEY_2", "")]
    store = store_from_env() if any(keys) else None
    if store is None:
        return None
    until = os.environ.get("SITE_KEYS_UNTIL", "").strip()
    return KeyPool(store, keys, int(os.environ.get(cap_env, str(cap_default))),
                   date.fromisoformat(until) if until else None, name=name)


def read_json(handler, limit: int = 16_384) -> dict | None:
    """The request body as a dict, or None when it is not JSON."""
    try:
        length = int(handler.headers.get("content-length") or 0)
        body = json.loads(handler.rfile.read(min(length, limit)) or b"{}")
    except (ValueError, json.JSONDecodeError):
        return None
    return body if isinstance(body, dict) else None


def send_json(handler, status: int, payload: dict) -> None:
    data = json.dumps(payload).encode()
    handler.send_response(status)
    handler.send_header("content-type", "application/json")
    handler.send_header("cache-control", "no-store")
    handler.end_headers()
    handler.wfile.write(data)
