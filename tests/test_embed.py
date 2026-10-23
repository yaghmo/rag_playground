import logging
import math
from datetime import date

from conftest import FakeStore
from _lib.quota import KeyPool
import embed

SITE_KEY = "AIzaSITEKEY000000000000000000000"
OWN_KEY = "AIzaVISITOR0000000000000000000000"


def fake_vector():
    # a 3072 vector whose 768 prefix is not unit length, so renormalising is visible
    return [0.01 * ((i % 7) + 1) for i in range(3072)]


def make_pool(cap=10, until=None, today=date(2026, 10, 23)):
    return KeyPool(FakeStore(), [SITE_KEY], cap, until, today=lambda: today)


def calls():
    seen = []

    def fn(key, text):
        seen.append((key, text))
        return fake_vector()

    return seen, fn


def test_rejects_bad_text():
    seen, fn = calls()
    for text in ["", "   ", "x" * 2001, None, 42]:
        status, body = embed.handle({"text": text}, {}, make_pool(), fn)
        assert status == 400 and body["error"]
    assert seen == []


def test_sizes_and_bytes():
    seen, fn = calls()
    status, body = embed.handle({"text": "Sales went up"}, {}, make_pool(), fn)
    assert status == 200
    assert body["model"] == "gemini-embedding-2" and body["source"] == "site"
    small, big = body["sizes"]
    assert (small["dims"], small["bytes"]) == (768, 3072)
    assert (big["dims"], big["bytes"]) == (3072, 12288)
    assert len(small["head"]) == len(big["head"]) == 8
    assert seen == [(SITE_KEY, "Sales went up")]


def test_small_vector_is_renormalised():
    vec = embed.truncate(fake_vector(), 768)
    assert len(vec) == 768
    assert abs(math.sqrt(sum(v * v for v in vec)) - 1) < 1e-6


def test_all_keys_capped_returns_429():
    _, fn = calls()
    p = make_pool(cap=1)
    embed.handle({"text": "a"}, {}, p, fn)
    status, body = embed.handle({"text": "b"}, {}, p, fn)
    assert status == 429
    assert "tomorrow" in body["error"] and "your own key" in body["error"]


def test_window_closed_requires_own_key():
    seen, fn = calls()
    p = make_pool(until=date(2026, 11, 1), today=date(2026, 11, 2))
    status, body = embed.handle({"text": "a"}, {}, p, fn)
    assert status == 403 and "your own key" in body["error"]
    status, body = embed.handle({"text": "a"}, {"X-Gemini-Key": OWN_KEY}, p, fn)
    assert status == 200 and body["source"] == "own"
    assert seen == [(OWN_KEY, "a")]
    assert p.store.data == {}


def test_header_lookup_ignores_case():
    _, fn = calls()
    status, body = embed.handle({"text": "a"}, {"x-gemini-key": OWN_KEY}, make_pool(), fn)
    assert status == 200 and body["source"] == "own"


def test_gemini_error_is_502_without_key():
    def boom(key, text):
        raise RuntimeError(f"API key {key} not valid")

    status, body = embed.handle({"text": "a"}, {}, make_pool(), boom)
    assert status == 502
    assert SITE_KEY not in str(body) and "AIza" not in str(body)


def test_own_key_not_logged(caplog):
    _, fn = calls()
    with caplog.at_level(logging.INFO):
        embed.handle({"text": "secret words"}, {"X-Gemini-Key": OWN_KEY}, make_pool(), fn)
    assert OWN_KEY not in caplog.text and "secret words" not in caplog.text
    assert "llm_call" in caplog.text


def test_no_pool_without_own_key_is_503():
    seen, fn = calls()
    status, body = embed.handle({"text": "a"}, {}, None, fn)
    assert status == 503 and "your own key" in body["error"]
    status, body = embed.handle({"text": "a"}, {"X-Gemini-Key": OWN_KEY}, None, fn)
    assert status == 200 and seen == [(OWN_KEY, "a")]


def test_store_down_is_503():
    class DownStore(FakeStore):
        def incr(self, key):
            raise ConnectionError("upstash unreachable")

    _, fn = calls()
    p = KeyPool(DownStore(), [SITE_KEY], 10, None, today=lambda: date(2026, 10, 23))
    status, body = embed.handle({"text": "a"}, {}, p, fn)
    assert status == 503 and SITE_KEY not in str(body)


def test_blank_own_key_takes_the_counted_pool_path():
    seen, fn = calls()
    p = make_pool()
    status, body = embed.handle({"text": "a"}, {"X-Gemini-Key": "\xa0"}, p, fn)
    assert status == 200 and body["source"] == "site"
    assert seen == [(SITE_KEY, "a")] and p.store.data["quota:0:2026-10-23"] == 1


def test_blank_own_key_after_window_is_403():
    _, fn = calls()
    p = make_pool(until=date(2026, 11, 1), today=date(2026, 11, 2))
    status, _ = embed.handle({"text": "a"}, {"X-Gemini-Key": " \xa0 "}, p, fn)
    assert status == 403


def test_one_visitor_cannot_drain_the_site_keys():
    _, fn = calls()
    p = make_pool(cap=100)
    ip = {"x-forwarded-for": "203.0.113.7, 10.0.0.1"}
    results = [embed.handle({"text": "a"}, ip, p, fn, client_cap=3)[0] for _ in range(4)]
    assert results == [200, 200, 200, 429]
    other = embed.handle({"text": "a"}, {"x-forwarded-for": "198.51.100.2"}, p, fn, client_cap=3)
    assert other[0] == 200


def test_client_limit_does_not_apply_to_own_key():
    _, fn = calls()
    p = make_pool(cap=100)
    hdr = {"x-forwarded-for": "203.0.113.7", "X-Gemini-Key": OWN_KEY}
    assert [embed.handle({"text": "a"}, hdr, p, fn, client_cap=1)[0] for _ in range(3)] == [200, 200, 200]


def test_pool_from_vercel_kv_names(monkeypatch):
    for k in ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]:
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", SITE_KEY)
    monkeypatch.setenv("KV_REST_API_URL", "https://example.upstash.io")
    monkeypatch.setenv("KV_REST_API_TOKEN", "token")
    assert embed._pool_from_env() is not None
