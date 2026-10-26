"""Daily cap on the site's Gemini keys.

Gemini free-tier quotas are per Google project and reset at midnight Pacific time, so the counters are keyed
by key index and Pacific date. The store is anything with incr/expire/get (Upstash Redis in production).
"""
from datetime import date, datetime, time, timedelta, timezone
from typing import Callable
from zoneinfo import ZoneInfo

PACIFIC = ZoneInfo("America/Los_Angeles")


class CapReached(Exception):
    """Every site key used its daily cap."""


class WindowClosed(Exception):
    """The period during which the site's own keys may be used is over."""


def pacific_date(now: datetime | None = None) -> date:
    return (now or datetime.now(timezone.utc)).astimezone(PACIFIC).date()


def seconds_to_reset(now: datetime | None = None) -> int:
    """Seconds until the next Pacific midnight plus an hour: a counter ends with its day, not two days later."""
    local = (now or datetime.now(timezone.utc)).astimezone(PACIFIC)
    midnight = datetime.combine(local.date() + timedelta(days=1), time.min, tzinfo=PACIFIC)
    # subtract in UTC: aware datetimes in one zone subtract as wall-clock time, which is wrong across a DST change
    return int((midnight.astimezone(timezone.utc) - local.astimezone(timezone.utc)).total_seconds()) + 3600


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
                self.store.expire(counter, seconds_to_reset())
            if used <= self.cap:
                return i, key
        raise CapReached


def client_allowed(store, function: str, client: str, cap: int, day: date) -> bool:
    """Count one site-key request for this visitor on this function today; False once they pass `cap`."""
    counter = f"client:{function}:{client}:{day.isoformat()}"
    used = store.incr(counter)
    if used == 1:
        store.expire(counter, seconds_to_reset())
    return used <= cap
