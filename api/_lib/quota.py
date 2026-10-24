"""Daily cap on the site's Gemini keys.

Gemini free-tier quotas are per Google project and reset at midnight Pacific time, so the counters are keyed
by key index and Pacific date. The store is anything with incr/expire/get (Upstash Redis in production).
"""
from datetime import date, datetime, timezone
from typing import Callable
from zoneinfo import ZoneInfo

PACIFIC = ZoneInfo("America/Los_Angeles")
COUNTER_TTL = 2 * 24 * 3600


class CapReached(Exception):
    """Every site key used its daily cap."""


class WindowClosed(Exception):
    """The period during which the site's own keys may be used is over."""


def pacific_date(now: datetime | None = None) -> date:
    return (now or datetime.now(timezone.utc)).astimezone(PACIFIC).date()


class KeyPool:
    def __init__(self, store, keys: list[str], cap: int, until: date | None,
                 today: Callable[[], date] = pacific_date, name: str = "quota"):
        # `name` keeps each demo's counters apart (generation and embedding have separate free quotas)
        self.store, self.keys, self.cap, self.until, self.today, self.name = store, keys, cap, until, today, name

    def take(self) -> tuple[int, str]:
        """Count one use on the first key under its cap and return (index, key)."""
        day = self.today()
        if self.until is not None and day > self.until:
            raise WindowClosed
        for i, key in enumerate(self.keys):
            if not key:
                continue
            counter = f"{self.name}:{i}:{day.isoformat()}"
            used = self.store.incr(counter)
            if used == 1:
                self.store.expire(counter, COUNTER_TTL)
            if used <= self.cap:
                return i, key
        raise CapReached


def client_allowed(store, client: str, cap: int, day: date) -> bool:
    """Count one site-key request for this visitor today; False once they pass `cap`."""
    counter = f"client:{client}:{day.isoformat()}"
    used = store.incr(counter)
    if used == 1:
        store.expire(counter, COUNTER_TTL)
    return used <= cap
