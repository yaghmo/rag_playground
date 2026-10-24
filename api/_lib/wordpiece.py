"""bge-small-en-v1.5's token count, the budget every chunk in the lab was cut to.

BERT uncased WordPiece over the model's own vocabulary (bge-small-vocab.txt, exported from the lab's GGUF file),
so the site needs no tokenizer package. tests/test_chunk.py checks it against the lab's counts.
"""
import unicodedata
from functools import lru_cache
from pathlib import Path

VOCAB_FILE = Path(__file__).with_name("bge-small-vocab.txt")


@lru_cache(maxsize=1)
def _vocab() -> tuple[frozenset[str], int]:
    """The vocabulary, and its longest piece (no match can be longer, so the search never looks further)."""
    words = VOCAB_FILE.read_text(encoding="utf-8").split("\n")
    return frozenset(words), max(len(w.removeprefix("##")) for w in words)


def _is_cjk(cp: int) -> bool:
    return (0x4E00 <= cp <= 0x9FFF or 0x3400 <= cp <= 0x4DBF or 0x20000 <= cp <= 0x2A6DF or 0x2A700 <= cp <= 0x2B73F
            or 0x2B740 <= cp <= 0x2B81F or 0x2B820 <= cp <= 0x2CEAF or 0xF900 <= cp <= 0xFAFF or 0x2F800 <= cp <= 0x2FA1F)


def _is_punct(ch: str) -> bool:
    cp = ord(ch)
    if 33 <= cp <= 47 or 58 <= cp <= 64 or 91 <= cp <= 96 or 123 <= cp <= 126:
        return True
    return unicodedata.category(ch).startswith("P")


def _words(text: str) -> list[str]:
    """Lowercase, strip accents, drop control characters, split on spaces, punctuation and CJK characters."""
    out, word = [], []

    def flush():
        if word:
            out.append("".join(word))
            word.clear()

    text = unicodedata.normalize("NFD", text.lower())
    for ch in text:
        cp = ord(ch)
        cat = unicodedata.category(ch)
        if cp == 0 or cp == 0xFFFD or (cat.startswith("C") and ch not in "\t\n\r"):
            continue
        if cat == "Mn":  # accents, after NFD
            continue
        if ch in " \t\n\r" or cat == "Zs":
            flush()
        elif _is_cjk(cp) or _is_punct(ch):
            flush()
            out.append(ch)
        else:
            word.append(ch)
    flush()
    return out


def _pieces(word: str) -> int:
    # no length limit on a word: llama.cpp, which counted the lab's tokens, has none (BERT stops at 100)
    (vocab, longest), start, n = _vocab(), 0, 0
    while start < len(word):
        end = min(len(word), start + longest)
        while end > start:
            piece = word[start:end] if start == 0 else "##" + word[start:end]
            if piece in vocab:
                break
            end -= 1
        if end == start:
            return 1  # no piece fits: the whole word is one [UNK]
        n += 1
        start = end
    return n


def count_tokens(text: str) -> int:
    """Tokens bge-small sees for `text`, with its [CLS] and [SEP]."""
    return 2 + sum(_pieces(w) for w in _words(text))
