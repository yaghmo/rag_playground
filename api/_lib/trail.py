"""The security trail: one content-free entry per live call (who as a hash, which function, how big), kept 30 days.

Never the file, a text, a passage, a question, an answer or a key. A failed write is logged and swallowed: the trail
must never change a response.
"""
import json
import logging
import os
from datetime import datetime, timezone

from .http import MissingSecret, client_id, header, store_from_env
from .quota import pacific_date

logger = logging.getLogger("api")
TRAIL_DAYS = 30
TRAIL_MAX_ENTRIES = 50_000  # per day: sustained spam cannot fill Redis


def _ttl_days() -> int:
    """TRAIL_DAYS, or 30 when it is missing, not a whole number or not positive."""
    try:
        days = int(os.environ.get("TRAIL_DAYS") or TRAIL_DAYS)
    except ValueError:
        return TRAIL_DAYS
    return days if days > 0 else TRAIL_DAYS


def _browser(ua: str) -> str:
    for mark, name in (("Edg/", "edge"), ("Firefox/", "firefox"), ("Chrome/", "chrome"), ("Safari/", "safari")):
        if mark in ua:
            return name
    return "other"


def _device(ua: str) -> str:
    if "iPad" in ua or "Tablet" in ua:
        return "tablet"
    return "phone" if any(m in ua for m in ("Mobi", "iPhone", "Android")) else "desktop"


def entry(headers: dict, function: str, status: int, source: str | None, chars: int, now: datetime | None = None) -> dict:
    ua = header(headers, "user-agent") or ""
    try:
        client = client_id(headers)
    except MissingSecret:
        client = "no-secret"
    return {"t": (now or datetime.now(timezone.utc)).isoformat(timespec="seconds"), "fn": function, "status": status,
            "client": client, "country": header(headers, "x-vercel-ip-country") or "?", "browser": _browser(ua),
            "device": _device(ua), "key": source, "chars": chars}


def record(store, headers: dict, function: str, status: int, source: str | None, chars: int, now: datetime | None = None) -> None:
    if store is None:
        return
    try:
        day = f"trail:{pacific_date(now)}"
        store.rpush(day, json.dumps(entry(headers, function, status, source, chars, now)))
        store.expire(day, _ttl_days() * 86400)  # every push: a failed first expire is repaired by the next entry
        store.ltrim(day, -TRAIL_MAX_ENTRIES, -1)
    except Exception as e:  # never the message: it could carry text
        logger.error("trail write failed: %s", type(e).__name__)


def body_chars(headers: dict, limit: int) -> int:
    """The request body's size in bytes, from content-length capped at what read_json reads, so the body is read once."""
    try:
        return min(int(header(headers, "content-length") or 0), limit)
    except ValueError:
        return 0


def pool_store(pool):
    """Where the trail goes: the key pool's store, else the configured one; None when there is none or it fails."""
    try:
        return pool.store if pool is not None else store_from_env()
    except Exception:
        return None
