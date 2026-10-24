from datetime import date

import pytest

from conftest import FakeStore
from _lib.http import Refused, client_of, header, pool_from_env, take_key
from _lib.quota import KeyPool

DAY = date(2026, 10, 24)


def test_header_is_case_insensitive():
    assert header({"X-Gemini-Key": "k"}, "x-gemini-key") == "k"
    assert header({}, "x-gemini-key") is None


def test_client_is_the_first_forwarded_hop():
    assert client_of({"X-Forwarded-For": "1.2.3.4, 10.0.0.1"}) == "1.2.3.4"
    assert client_of({}) == "unknown"
    assert client_of({"x-forwarded-for": " "}) == "unknown"


def test_named_pool_keeps_its_own_counters():
    store = FakeStore()
    KeyPool(store, ["k"], 5, None, today=lambda: DAY, name="gen").take()
    KeyPool(store, ["k"], 5, None, today=lambda: DAY).take()
    assert store.data == {f"gen:0:{DAY}": 1, f"quota:0:{DAY}": 1}


def test_take_key_prefers_the_visitors_own_key():
    assert take_key({"X-Gemini-Key": " mine "}, None, 30) == ("mine", "own")


def test_take_key_without_a_pool_is_unavailable():
    with pytest.raises(Refused) as e:
        take_key({}, None, 30)
    assert e.value.status == 503


def test_take_key_counts_the_visitor_then_the_key():
    pool = KeyPool(FakeStore(), ["site"], 5, None, today=lambda: DAY)
    assert take_key({"x-forwarded-for": "9.9.9.9"}, pool, 1) == ("site", 0)
    with pytest.raises(Refused) as e:
        take_key({"x-forwarded-for": "9.9.9.9"}, pool, 1)
    assert e.value.status == 429


def test_pool_from_env_is_none_without_redis(monkeypatch):
    for k in ("UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    assert pool_from_env("gen", "REWRITE_DAILY_CAP_PER_KEY", 100) is None
