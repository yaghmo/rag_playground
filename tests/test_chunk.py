import json
from datetime import date
from pathlib import Path
from types import SimpleNamespace

import pytest

from conftest import FakeStore
import chunk
from _lib.chunking import chunk_sections
from _lib.wordpiece import count_tokens

FIXTURES = Path(__file__).parent / "fixtures"
DAY = date(2026, 10, 24)
TEXT = "Revenue grew 12% in 2018.\n\nSales went up in every region. Costs fell.\n\n" + "Margins held steady. " * 60


def test_counts_tokens_like_the_lab():
    cases = json.loads((FIXTURES / "bge_counts.json").read_text(encoding="utf-8"))
    wrong = [(c["text"][:40], c["tokens"], count_tokens(c["text"])) for c in cases if count_tokens(c["text"]) != c["tokens"]]
    assert wrong == []


def test_token_counts_add_up_across_whitespace():
    # the chunker counts each unit once and sums: only right if this holds for every case the lab counted
    texts = [c["text"] for c in json.loads((FIXTURES / "bge_counts.json").read_text(encoding="utf-8"))]
    for a, b in zip(texts, texts[1:]):
        for joiner in (" ", "\n", "\n\n"):
            assert count_tokens(a + joiner + b) == count_tokens(a) + count_tokens(b) - count_tokens("")


def test_chunks_like_the_lab():
    provider = SimpleNamespace(count_tokens=count_tokens, max_tokens=512)
    for case in json.loads((FIXTURES / "lab_chunks.json").read_text(encoding="utf-8")):
        got = chunk_sections(case["text"], provider, max_tokens=case["tokens"], title=case["title"])
        assert [{"content": c["content"], "token_count": c["token_count"]} for c in got] == case["chunks"]


def run(body, store=None, cap=200):
    return chunk.handle(body, {"x-forwarded-for": "1.2.3.4"}, store, cap, today=lambda: DAY)


@pytest.mark.parametrize("body", [{}, {"text": "  "}, {"text": None}, {"text": "x" * 20_001}])
def test_refuses_empty_or_huge_text(body):
    status, payload = run(body)
    assert status == 400 and payload["error"]


@pytest.mark.parametrize("sizes", [[10, 128], [128, 2000], [128], "128,512", [128, "512"]])
def test_refuses_sizes_outside_the_range(sizes):
    status, _ = run({"text": TEXT, "sizes": sizes})
    assert status == 400


def test_smaller_size_gives_more_chunks_each_within_its_size():
    status, payload = run({"text": TEXT, "sizes": [128, 512]})
    assert status == 200
    small, large = payload["sizes"]
    assert (small["tokens"], large["tokens"]) == (128, 512)
    assert len(small["chunks"]) > len(large["chunks"]) >= 1
    for s in payload["sizes"]:
        assert all(count_tokens(c) <= s["tokens"] for c in s["chunks"])


@pytest.mark.parametrize("text", ["a" * 5000, "日本語のテキストです。" * 200, "word " * 3000])
def test_odd_text_still_gives_chunks(text):
    status, payload = run({"text": text, "sizes": [128, 512]})
    assert status == 200
    assert all(s["chunks"] for s in payload["sizes"])


def test_visitor_cap_applies_when_the_store_is_set():
    store = FakeStore()
    assert run({"text": TEXT, "sizes": [128, 512]}, store, cap=1)[0] == 200
    assert run({"text": TEXT, "sizes": [128, 512]}, store, cap=1)[0] == 429


def test_without_the_hash_secret_it_cuts_with_no_cap(monkeypatch):
    monkeypatch.delenv("CLIENT_HASH_SECRET", raising=False)
    store = FakeStore()
    assert run({"text": TEXT, "sizes": [128, 512]}, store, cap=1)[0] == 200
    assert run({"text": TEXT, "sizes": [128, 512]}, store, cap=1)[0] == 200
    assert store.data == {}


PAGES_TEXT = ("Revenue grew in 2018. " * 40) + "\n\n<!-- page-break -->\n\n" + ("Costs fell sharply. " * 40)


def test_a_failing_store_still_cuts():
    class Down(FakeStore):
        def incr(self, key):
            raise ConnectionError

    assert run({"text": TEXT, "sizes": [128, 512]}, Down())[0] == 200


def test_pages_mode_gives_each_chunk_its_page_and_token_count():
    status, payload = run({"text": PAGES_TEXT, "sizes": [128], "pages": True})
    assert status == 200
    chunks = payload["sizes"][0]["chunks"]
    assert {c["page"] for c in chunks} == {1, 2}
    assert all(set(c) == {"content", "page", "tokens"} and c["tokens"] == count_tokens(c["content"]) for c in chunks)


def test_pages_mode_takes_up_to_three_sizes():
    status, payload = run({"text": PAGES_TEXT, "sizes": [128, 256, 512], "pages": True})
    assert status == 200 and [s["tokens"] for s in payload["sizes"]] == [128, 256, 512]


@pytest.mark.parametrize("sizes", [[100], [], [64], [128, 256, 512, 128], "128"])
def test_pages_mode_refuses_other_sizes(sizes):
    assert run({"text": PAGES_TEXT, "sizes": sizes, "pages": True})[0] == 400


def test_pages_mode_allows_600k_characters_and_no_more():
    assert run({"text": "word " * 120000, "sizes": [512], "pages": True})[0] == 200
    assert run({"text": "x" * 600_001, "sizes": [512], "pages": True})[0] == 400
    assert run({"text": "x" * 20_001, "sizes": [128, 512]})[0] == 400


def test_old_call_still_returns_plain_strings():
    _, payload = run({"text": TEXT, "sizes": [128, 512]})
    assert all(isinstance(c, str) for s in payload["sizes"] for c in s["chunks"])
