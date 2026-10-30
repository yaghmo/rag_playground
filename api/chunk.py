"""POST /api/chunk: cut a pasted text into passages at two sizes, with the lab's own chunker and token count.

No model and no key: the text is cut here and sent back, never stored or logged. A per-visitor daily cap applies
when the counter store is configured.
"""
import logging
import os
import sys
from http.server import BaseHTTPRequestHandler
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.chunking import chunk_sections  # noqa: E402
from _lib.http import MSG_CLIENT, MissingSecret, client_id, read_json, send_json, store_from_env  # noqa: E402
from _lib.quota import client_allowed, pacific_date  # noqa: E402
from _lib.trail import body_chars, record  # noqa: E402
from _lib.wordpiece import count_tokens  # noqa: E402

logger = logging.getLogger("api")
MAX_CHARS = 20_000
MAX_CHARS_PAGES = 600_000  # a whole PDF's text, pages joined by PAGE_BREAK, for the playground notebook
PAGES_SIZES = (128, 256, 512)
MIN_TOKENS, MAX_TOKENS = 64, 1024
DEFAULT_SIZES = [128, 512]
CLIENT_CAP = 200


def handle(body: dict, headers: dict, store, client_cap: int = CLIENT_CAP, today=pacific_date) -> tuple[int, dict]:
    text = body.get("text")
    if not isinstance(text, str) or not text.strip():
        return 400, {"error": "Paste some text to cut."}
    pages = body.get("pages") is True
    max_chars = MAX_CHARS_PAGES if pages else MAX_CHARS
    if len(text) > max_chars:
        return 400, {"error": f"Keep it under {max_chars:,} characters."}
    sizes = body.get("sizes", DEFAULT_SIZES)
    if pages:
        if (not isinstance(sizes, list) or not 1 <= len(sizes) <= 3
                or not all(isinstance(n, int) and not isinstance(n, bool) and n in PAGES_SIZES for n in sizes)):
            return 400, {"error": "Choose one to three sizes from 128, 256 and 512 tokens."}
    elif (not isinstance(sizes, list) or len(sizes) != 2
            or not all(isinstance(n, int) and not isinstance(n, bool) and MIN_TOKENS <= n <= MAX_TOKENS for n in sizes)):
        return 400, {"error": f"Choose two sizes between {MIN_TOKENS} and {MAX_TOKENS} tokens."}

    if store is not None:
        try:
            if not client_allowed(store, "chunk", client_id(headers), client_cap, today()):
                return 429, {"error": MSG_CLIENT}
        except MissingSecret:  # no way to hash the address: cut without a cap, it costs no quota
            logger.error("CLIENT_HASH_SECRET is not set")
        except Exception as e:  # the counter store is down: cut anyway, it costs no quota
            logger.error("quota store failed: %s", type(e).__name__)

    # bge-small's context is 512 tokens; the lab's budget allows a chunk up to the size asked
    provider = SimpleNamespace(count_tokens=count_tokens, max_tokens=max(sizes))
    if pages:
        def cut(n):
            return [{"content": c["content"], "page": c["page"], "tokens": count_tokens(c["content"])}
                    for c in chunk_sections(text, provider, max_tokens=n)]
        return 200, {"sizes": [{"tokens": n, "chunks": cut(n)} for n in sizes]}
    return 200, {"sizes": [{"tokens": n, "chunks": [c["content"] for c in chunk_sections(text, provider, max_tokens=n)]} for n in sizes]}


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        limit = MAX_CHARS_PAGES * 4 + 1024  # the widest body; handle() enforces the per-mode text limit
        body = read_json(self, limit=limit)
        try:
            store = store_from_env()
        except Exception:  # the counter store is down: cut anyway, it costs no quota
            store = None
        if body is None:
            status, payload = 400, {"error": "Send JSON like {\"text\": \"...\", \"sizes\": [128, 512]}."}
        else:
            status, payload = handle(body, dict(self.headers), store, int(os.environ.get("CHUNK_CLIENT_DAILY_CAP", str(CLIENT_CAP))))
        record(store, dict(self.headers), "chunk", status, None, body_chars(self.headers, limit))
        send_json(self, status, payload)
