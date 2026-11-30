import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "api"))


class FakeStore:
    """In-memory stand-in for the Upstash client: incr, expire, get, rpush, lrange, ltrim, hincrby."""

    def __init__(self):
        self.data: dict[str, int] = {}
        self.ttl: dict[str, int] = {}
        self.lists: dict[str, list] = {}
        self.hashes: dict[str, dict[str, int]] = {}

    def incr(self, key):
        self.data[key] = self.data.get(key, 0) + 1
        return self.data[key]

    def expire(self, key, seconds):
        self.ttl[key] = seconds

    def get(self, key):
        return self.data.get(key)

    def hincrby(self, key, field, increment):
        h = self.hashes.setdefault(key, {})
        h[field] = h.get(field, 0) + increment
        return h[field]

    def rpush(self, key, value):
        self.lists.setdefault(key, []).append(value)
        return len(self.lists[key])

    def lrange(self, key, start, end):
        items = self.lists.get(key, [])
        return items[start:] if end == -1 else items[start:end + 1]

    def ltrim(self, key, start, end):
        items = self.lists.get(key, [])
        self.lists[key] = items[start:] if end == -1 else items[start:end + 1]


@pytest.fixture(autouse=True)
def hash_secret(monkeypatch):
    """Visitors' addresses are hashed with this; a test of the unset case deletes it."""
    monkeypatch.setenv("CLIENT_HASH_SECRET", "test-secret")

