"""POST /api/count: adds one to a daily total (a visit, or a finished quiz by result).

Totals only. The request's address, browser and country are never read, and nothing goes to the security trail.
"""
import logging
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.http import read_json, store_from_env  # noqa: E402
from _lib.quota import pacific_date  # noqa: E402

logger = logging.getLogger("api")

EVENTS = {"visit", "quiz-low", "quiz-mid", "quiz-high"}


def handle(body: dict | None, store) -> int:
    event = body.get("event") if body else None
    if not isinstance(event, str) or event not in EVENTS:
        return 400
    # shortcut: no cap per visitor, since a cap needs the address. If totals get inflated, add Vercel's rate limiting.
    if store is not None:
        store.hincrby(f"count:{event}", pacific_date().isoformat(), 1)
    return 204


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        body = read_json(self, limit=200)
        try:
            status = handle(body, store_from_env())
        except Exception as e:  # a lost count must never show on the page
            logger.error("count failed: %s", type(e).__name__)
            status = 204
        self.send_response(status)
        self.send_header("cache-control", "no-store")
        self.end_headers()
