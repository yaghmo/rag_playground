import sys
from pathlib import Path

import count
from conftest import FakeStore
from _lib.quota import pacific_date

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import stats  # noqa: E402


def test_counts_an_event_under_its_day_and_writes_nothing_else():
    s = FakeStore()
    assert count.handle({"event": "visit"}, s) == 204
    assert count.handle({"event": "visit"}, s) == 204
    assert s.hashes == {"count:visit": {pacific_date().isoformat(): 2}}
    assert not s.data and not s.lists


def test_refuses_anything_else():
    s = FakeStore()
    for body in (None, {}, {"event": "trail"}, {"event": 3}, {"event": ["visit"]}):
        assert count.handle(body, s) == 400
    assert not s.hashes


def test_no_store_is_not_an_error():
    assert count.handle({"event": "quiz-high"}, None) == 204


def test_rows_total_the_days():
    counts = {"visit": {"2026-12-01": "5", "2026-12-02": "2"}, "quiz-low": {},
              "quiz-mid": {"2026-12-02": 1}, "quiz-high": {"2026-12-01": 3}}
    assert stats.rows(counts) == [("2026-12-01", 5, 3, 3), ("2026-12-02", 2, 1, 0), ("total", 7, 4, 3)]
