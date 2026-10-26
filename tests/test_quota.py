from datetime import date, datetime, timezone

import pytest

from conftest import FakeStore
from _lib.quota import CapReached, KeyPool, WindowClosed, pacific_date, seconds_to_reset


def pool(keys, cap, until=None, today=date(2026, 10, 23)):
    return KeyPool(FakeStore(), keys, cap, until, today=lambda: today)


def test_takes_first_key_until_cap():
    p = pool(["a", "b"], cap=2)
    assert [p.take()[0] for _ in range(3)] == [0, 0, 1]


def test_all_keys_capped_raises():
    p = pool(["a", "b"], cap=1)
    p.take(), p.take()
    with pytest.raises(CapReached):
        p.take()


def test_window_closed_raises():
    p = pool(["a"], cap=5, until=date(2026, 11, 20), today=date(2026, 11, 21))
    with pytest.raises(WindowClosed):
        p.take()


def test_last_day_of_window_still_open():
    p = pool(["a"], cap=5, until=date(2026, 11, 20), today=date(2026, 11, 20))
    assert p.take() == (0, "a")


def test_empty_keys_are_skipped():
    p = pool(["", "b"], cap=5)
    assert p.take() == (1, "b")


def test_counter_key_uses_pacific_date_and_expires():
    store = FakeStore()
    KeyPool(store, ["a"], 5, None, today=lambda: date(2026, 10, 23)).take()
    assert store.data == {"quota:0:2026-10-23": 1}
    assert abs(store.ttl["quota:0:2026-10-23"] - seconds_to_reset()) <= 2


def test_pacific_date_lags_utc():
    assert pacific_date(datetime(2026, 10, 24, 6, 0, tzinfo=timezone.utc)) == date(2026, 10, 23)


def test_counters_end_one_hour_after_the_next_pacific_midnight():
    assert seconds_to_reset(datetime(2026, 10, 27, 6, 59, tzinfo=timezone.utc)) == 60 + 3600  # 23:59 PDT
    assert seconds_to_reset(datetime(2026, 10, 27, 7, 0, tzinfo=timezone.utc)) == 86400 + 3600  # 00:00 PDT


def test_visitor_counters_are_kept_per_function():
    from _lib.quota import client_allowed
    store = FakeStore()
    day = date(2026, 10, 24)
    assert client_allowed(store, "chunk", "abc", 1, day) and not client_allowed(store, "chunk", "abc", 1, day)
    assert client_allowed(store, "gen-answer", "abc", 1, day)
    assert set(store.data) == {"client:chunk:abc:2026-10-24", "client:gen-answer:abc:2026-10-24"}
