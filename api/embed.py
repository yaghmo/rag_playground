"""POST /api/embed: one text, embedded live by Gemini, shown at 768 and 3072 numbers.

The site's keys are used under a daily cap (api/_lib/quota.py); a visitor may send their own key in the
X-Gemini-Key header instead. Neither the key nor the text is ever logged.
"""
import json
import logging
import math
import os
import sys
import time
from datetime import date
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.quota import CapReached, KeyPool, WindowClosed, client_allowed  # noqa: E402

logger = logging.getLogger("api.embed")
logging.basicConfig(level=logging.INFO)

MODEL = "gemini-embedding-2"
MAX_CHARS = 2000
SIZES = (768, 3072)
HEAD = 8
MSG_CAPPED = "The free demo used its quota for today. Try again tomorrow, or use your own key."
MSG_WINDOW = "The site's free keys have ended. Use your own key to run this live."
MSG_FAILED = "Gemini did not answer. Showing the saved example instead."
MSG_CLIENT = "You used today's free runs. Try again tomorrow, or use your own key."
CLIENT_CAP = 30
MSG_UNAVAILABLE = "The free demo is not available right now. Use your own key, or read the saved example."


def truncate(vector: list[float], dims: int) -> list[float]:
    """First `dims` numbers, rescaled to length 1 (the model is trained so that prefixes still work)."""
    head = vector[:dims]
    norm = math.sqrt(sum(v * v for v in head)) or 1.0
    return [v / norm for v in head]


def _header(headers: dict, name: str) -> str | None:
    for k, v in headers.items():
        if k.lower() == name.lower():
            return v
    return None


def _log(status: str, source, chars: int, ms: int) -> None:
    logger.info(json.dumps({"kind": "llm_call", "model": MODEL, "purpose": "embed_demo", "status": status,
                            "key": source, "input_chars": chars, "ms": ms}))


def _client(headers: dict) -> str:
    """The visitor's address as Vercel reports it (first hop of x-forwarded-for)."""
    return (_header(headers, "x-forwarded-for") or "unknown").split(",")[0].strip() or "unknown"


def handle(body: dict, headers: dict, pool: KeyPool | None, embed_fn, client_cap: int = CLIENT_CAP) -> tuple[int, dict]:
    text = body.get("text") if isinstance(body, dict) else None
    if not isinstance(text, str) or not text.strip():
        return 400, {"error": "Type some text to embed."}
    if len(text) > MAX_CHARS:
        return 400, {"error": f"Keep it under {MAX_CHARS} characters."}

    own = (_header(headers, "X-Gemini-Key") or "").strip()
    if own:
        key, source = own, "own"
    else:
        if pool is None:
            return 503, {"error": MSG_UNAVAILABLE}
        try:
            if pool.until is not None and pool.today() > pool.until:
                raise WindowClosed
            if not client_allowed(pool.store, _client(headers), client_cap, pool.today()):
                return 429, {"error": MSG_CLIENT}
            index, key = pool.take()
        except CapReached:
            return 429, {"error": MSG_CAPPED}
        except WindowClosed:
            return 403, {"error": MSG_WINDOW}
        except Exception as e:  # the counter store is down: refuse rather than spend keys uncounted
            logger.error("quota store failed: %s", type(e).__name__)
            return 503, {"error": MSG_UNAVAILABLE}
        source = index

    start = time.perf_counter()
    try:
        vector = embed_fn(key, text)
    except Exception as e:  # any SDK, network or key failure: never echo it, it can contain the key
        _log(f"error:{type(e).__name__}", "own" if own else source, len(text), round(1000 * (time.perf_counter() - start)))
        return 502, {"error": MSG_FAILED}
    _log("ok", "own" if own else source, len(text), round(1000 * (time.perf_counter() - start)))

    sizes = [{"dims": d, "bytes": d * 4, "head": [round(v, 5) for v in truncate(vector, d)[:HEAD]]} for d in SIZES]
    return 200, {"model": MODEL, "sizes": sizes, "source": "own" if own else "site"}


def _pool_from_env() -> KeyPool | None:
    """None when the counter store or the keys are not configured: only visitors' own keys work then."""
    from upstash_redis import Redis

    keys = [os.environ.get("GEMINI_API_KEY", ""), os.environ.get("GEMINI_API_KEY_2", "")]
    # the Vercel marketplace integration may inject KV_REST_API_* instead of UPSTASH_REDIS_REST_*
    url = os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN")
    if not any(keys) or not url or not token:
        return None

    until = os.environ.get("SITE_KEYS_UNTIL", "").strip()
    return KeyPool(Redis(url=url, token=token), keys,
                   int(os.environ.get("EMBED_DAILY_CAP_PER_KEY", "900")),
                   date.fromisoformat(until) if until else None)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        from _lib.gemini import embed

        try:
            length = int(self.headers.get("content-length") or 0)
            body = json.loads(self.rfile.read(min(length, 16_384)) or b"{}")
        except (ValueError, json.JSONDecodeError):
            status, payload = 400, {"error": "Send JSON like {\"text\": \"...\"}."}
        else:
            status, payload = handle(body, dict(self.headers), _pool_from_env(), embed,
                                     int(os.environ.get("CLIENT_DAILY_CAP", str(CLIENT_CAP))))
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("cache-control", "no-store")
        self.end_headers()
        self.wfile.write(data)
