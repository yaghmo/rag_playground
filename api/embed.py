"""POST /api/embed: one text, embedded live by Gemini, shown at 768 and 3072 numbers.

The site's keys are used under a daily cap (api/_lib/quota.py); a visitor may send their own key in the
X-Gemini-Key header instead. Neither the key nor the text is ever logged.
"""
import logging
import math
import os
import sys
import time
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.http import MSG_FAILED, Refused, log_call, pool_from_env, read_json, send_json, take_key  # noqa: E402
from _lib.quota import KeyPool  # noqa: E402
from _lib.trail import body_chars, pool_store, record  # noqa: E402

logging.basicConfig(level=logging.INFO)

MODEL = "gemini-embedding-2"
MAX_CHARS = 2000
SIZES = (768, 3072)
HEAD = 8
CLIENT_CAP = 30


def truncate(vector: list[float], dims: int) -> list[float]:
    """First `dims` numbers, rescaled to length 1 (the model is trained so that prefixes still work)."""
    head = vector[:dims]
    norm = math.sqrt(sum(v * v for v in head)) or 1.0
    return [v / norm for v in head]


def handle(body: dict, headers: dict, pool: KeyPool | None, embed_fn, client_cap: int = CLIENT_CAP) -> tuple[int, dict]:
    text = body.get("text") if isinstance(body, dict) else None
    if not isinstance(text, str) or not text.strip():
        return 400, {"error": "Type some text to embed."}
    if len(text) > MAX_CHARS:
        return 400, {"error": f"Keep it under {MAX_CHARS} characters."}

    try:
        key, source = take_key(headers, pool, client_cap)
    except Refused as r:
        return r.status, r.payload

    start = time.perf_counter()
    try:
        vector = embed_fn(key, text)
    except Exception as e:  # any SDK, network or key failure: never echo it, it can contain the key
        log_call(MODEL, "embed_demo", f"error:{type(e).__name__}", source, len(text), round(1000 * (time.perf_counter() - start)))
        return 502, {"error": MSG_FAILED}
    log_call(MODEL, "embed_demo", "ok", source, len(text), round(1000 * (time.perf_counter() - start)))

    sizes = [{"dims": d, "bytes": d * 4, "head": [round(v, 5) for v in truncate(vector, d)[:HEAD]]} for d in SIZES]
    return 200, {"model": MODEL, "sizes": sizes, "source": "own" if source == "own" else "site"}


def _pool_from_env() -> KeyPool | None:
    return pool_from_env("quota", "EMBED_DAILY_CAP_PER_KEY", 900)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        from _lib.gemini import embed

        body = read_json(self)
        pool = _pool_from_env()
        if body is None:
            status, payload = 400, {"error": "Send JSON like {\"text\": \"...\"}."}
        else:
            status, payload = handle(body, dict(self.headers), pool, embed,
                                     int(os.environ.get("CLIENT_DAILY_CAP", str(CLIENT_CAP))))
        record(pool_store(pool), dict(self.headers), "embed", status, payload.get("source"), body_chars(self.headers, 16_384))
        send_json(self, status, payload)
