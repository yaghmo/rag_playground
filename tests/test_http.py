from datetime import date

import pytest

from conftest import FakeStore
from _lib.http import MSG_UNAVAILABLE, MSG_WINDOW, MissingSecret, Refused, client_id, client_of, header, pool_from_env, take_key
from _lib.quota import KeyPool

DAY = date(2026, 10, 24)


def test_header_is_case_insensitive():
    assert header({"X-Gemini-Key": "k"}, "x-gemini-key") == "k"
    assert header({}, "x-gemini-key") is None


def test_client_is_the_first_forwarded_hop():
    assert client_of({"X-Forwarded-For": "1.2.3.4, 10.0.0.1"}) == "1.2.3.4"
    assert client_of({}) == "unknown"
    assert client_of({"x-forwarded-for": " "}) == "unknown"


def test_client_id_is_a_keyed_hash_of_the_address():
    h = {"x-forwarded-for": "1.2.3.4"}
    cid = client_id(h, "s")
    assert len(cid) == 16 and int(cid, 16) >= 0
    assert cid != client_id(h, "t")
    assert "1.2.3.4" not in cid
    assert cid == client_id({"X-Forwarded-For": "1.2.3.4, 10.0.0.1"}, "s")
    assert client_id({}, "s") == client_id({"x-forwarded-for": "unknown"}, "s")


def test_client_id_needs_a_secret():
    with pytest.raises(MissingSecret):
        client_id({"x-forwarded-for": "1.2.3.4"}, "")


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


def test_take_key_without_the_hash_secret_refuses_site_keys_but_not_own_keys(monkeypatch, caplog):
    monkeypatch.delenv("CLIENT_HASH_SECRET", raising=False)
    pool = KeyPool(FakeStore(), ["site"], 5, None, today=lambda: DAY)
    with caplog.at_level("ERROR", logger="api"), pytest.raises(Refused) as e:
        take_key({"x-forwarded-for": "1.2.3.4"}, pool, 30)
    assert (e.value.status, e.value.payload) == (503, {"error": MSG_UNAVAILABLE})
    assert "CLIENT_HASH_SECRET is not set" in caplog.text
    assert pool.store.data == {}
    assert take_key({"X-Gemini-Key": "mine"}, pool, 30) == ("mine", "own")


def test_the_address_never_reaches_the_store(monkeypatch):
    monkeypatch.setenv("CLIENT_HASH_SECRET", "s")
    pool = KeyPool(FakeStore(), ["site"], 5, None, today=lambda: DAY)
    take_key({"x-forwarded-for": "1.2.3.4"}, pool, 30)
    assert pool.store.data and not any("1.2.3.4" in k for k in pool.store.data)


def test_take_key_after_the_window_closes_is_403_and_counts_nothing():
    pool = KeyPool(FakeStore(), ["site"], 5, date(2026, 11, 30), today=lambda: date(2026, 12, 1))
    with pytest.raises(Refused) as e:
        take_key({"x-forwarded-for": "1.2.3.4"}, pool, 30)
    assert (e.value.status, e.value.payload) == (403, {"error": MSG_WINDOW})
    assert pool.store.data == {}
    assert take_key({"X-Gemini-Key": "mine"}, pool, 30) == ("mine", "own")  # a visitor's own key still works


def test_take_key_on_the_last_day_of_the_window_still_serves_a_site_key():
    pool = KeyPool(FakeStore(), ["site"], 5, date(2026, 11, 30), today=lambda: date(2026, 11, 30))
    assert take_key({"x-forwarded-for": "1.2.3.4"}, pool, 30) == ("site", 0)


def test_pool_from_env_reads_the_closing_date_as_an_iso_day(monkeypatch):
    monkeypatch.setenv("UPSTASH_REDIS_REST_URL", "https://example.invalid")
    monkeypatch.setenv("UPSTASH_REDIS_REST_TOKEN", "t")
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    monkeypatch.setenv("SITE_KEYS_UNTIL", " 2026-11-30 ")
    assert pool_from_env("gen", "X_CAP", 5).until == date(2026, 11, 30)
    monkeypatch.setenv("SITE_KEYS_UNTIL", "")
    assert pool_from_env("gen", "X_CAP", 5).until is None
