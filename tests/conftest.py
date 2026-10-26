import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "api"))


class FakeStore:
    """In-memory stand-in for the Upstash client: incr, expire, get."""

    def __init__(self):
        self.data: dict[str, int] = {}
        self.ttl: dict[str, int] = {}

    def incr(self, key):
        self.data[key] = self.data.get(key, 0) + 1
        return self.data[key]

    def expire(self, key, seconds):
        self.ttl[key] = seconds

    def get(self, key):
        return self.data.get(key)


@pytest.fixture(autouse=True)
def hash_secret(monkeypatch):
    """Visitors' addresses are hashed with this; a test of the unset case deletes it."""
    monkeypatch.setenv("CLIENT_HASH_SECRET", "test-secret")
