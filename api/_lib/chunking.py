"""Structure-aware, token-budgeted chunking: the lab app's app/chunking.py, copied without the file readers.

Keep it in step with the lab: tests/test_chunk.py checks it cuts the same chunks as the lab on saved cases.
"""

import logging
import re
import unicodedata
from types import SimpleNamespace

logger = logging.getLogger(__name__)

_BLANK_LINE = re.compile(r"\n\s*\n+")
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
_HEADING = re.compile(r"^(#+)\s+(.+)$")  # >6 levels: docling can emit them
_HEADING_LINE = re.compile(r"^ {0,3}#+\s+.+$", re.M)
_TABLE_RULE = re.compile(r"^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$")  # the |---|---| line under a table's header row


PAGE_BREAK = "<!-- page-break -->"  # docling marks page ends with this; chunks record their page


def _clean_text(text: str) -> str:
    """Remove invisible unicode noise only. Content is never rewritten: digits, punctuation,
    repeated characters and code indentation all survive (they carry facts)."""
    text = unicodedata.normalize("NFKC", text)
    # control, format (zero-width, soft hyphen, BOM), private-use and surrogate chars
    text = "".join(c for c in text if c in "\n\t" or unicodedata.category(c) not in ("Cc", "Cf", "Co", "Cs"))
    text = re.sub(r"[.·]{4,}", " ", text)  # dot leaders from PDF tables of contents
    text = re.sub(r"(?<=\S)[ \t]{2,}", " ", text)  # inner space runs; leading indentation kept
    return text.rstrip().lstrip("\n")


def split_structure(text: str) -> list[str]:
    """Split markdown into structural units (headings, paragraphs) on blank lines,
    cleaning unicode noise and repeated chars/words within each unit."""
    return [_clean_text(u) for u in _BLANK_LINE.split(text.strip()) if u.strip()]


def _cost(text: str, provider, empty: int) -> int:
    """What `text` adds to a whitespace join: WordPiece splits on whitespace first, so
    count(a + " " + b) == count(a) + count(b) - count("") exactly (tests/test_chunk.py checks it)."""
    return provider.count_tokens(text) - empty


def _greedy_fill(units: list[str], provider, joiner: str) -> list[str]:
    """Merge units up to provider.max_tokens, joined by `joiner` (whitespace).
    Each unit is counted once: re-counting the growing join made a 100-page table-heavy PDF take 90 s."""
    empty = provider.count_tokens("")
    pieces = []
    current: list[str] = []
    total = 0
    for unit in units:
        n = _cost(unit, provider, empty)
        if current and empty + total + n > provider.max_tokens:
            pieces.append(joiner.join(current))
            current, total = [unit], n
        else:
            current.append(unit)
            total += n
    if current:
        pieces.append(joiner.join(current))
    return pieces


def _split_by_words(unit: str, provider) -> list[str]:
    """Last-resort hard split, word by word, for a chunk with no sentence boundary."""
    return _greedy_fill(unit.split(), provider, " ")


def _split_table(unit: str, provider) -> list[str] | None:
    """A Markdown table that alone exceeds provider.max_tokens (Docling tables, Excel and CSV through
    markitdown): cut between rows, never inside one, and repeat the header row and its rule on every piece,
    so no piece is rows of values without their column names. None if `unit` is not such a table.
    FinanceBench, header lines repeated on statement pages: page hit@10 0.473 to 0.513 (eval/RESULTS.md)."""
    lines = unit.split("\n")
    # shortcut: a caption glued above the header row (no blank line) hides the table, split it off when seen
    if len(lines) < 3 or "|" not in lines[0] or not _TABLE_RULE.match(lines[1]):
        return None
    header = "\n".join(lines[:2])
    if provider.count_tokens(header) > provider.max_tokens // 2:  # too wide to repeat: no room left for rows
        return None
    with_header = SimpleNamespace(count_tokens=lambda rows: provider.count_tokens(f"{header}\n{rows}"),
                                  max_tokens=provider.max_tokens)
    return [f"{header}\n{rows}" for rows in _greedy_fill(lines[2:], with_header, "\n")]


def _split_oversized(unit: str, provider) -> list[str]:
    """Split a unit that alone exceeds provider.max_tokens: a table between its rows, text at sentence
    boundaries, falling back to word-by-word only for a single row or sentence that alone is still too big."""
    if provider.count_tokens(unit) <= provider.max_tokens:
        return [unit]
    if (table := _split_table(unit, provider)) is not None:
        return [p for piece in table for p in
                ([piece] if provider.count_tokens(piece) <= provider.max_tokens else _split_by_words(piece, provider))]
    sentences = [s for s in _SENTENCE_END.split(unit) if s.strip()]
    if len(sentences) <= 1:
        return _split_by_words(unit, provider)

    pieces = []
    for piece in _greedy_fill(sentences, provider, " "):
        if provider.count_tokens(piece) > provider.max_tokens:
            pieces.extend(_split_by_words(piece, provider))
        else:
            pieces.append(piece)
    return pieces


def chunk(text: str, provider) -> list[str]:
    """Greedily merge structural units up to provider.max_tokens; hard-split units
    that alone exceed it. Carries the last unit of a chunk forward as overlap."""
    pieces = [p for unit in split_structure(text) for p in _split_oversized(unit, provider)]
    if not pieces:
        return []

    empty = provider.count_tokens("")
    chunks = []
    current: list[str] = []
    total = 0
    for piece in pieces:
        n = _cost(piece, provider, empty)
        if current and empty + total + n > provider.max_tokens:
            chunks.append("\n\n".join(current))
            kept = _cost(current[-1], provider, empty)
            if empty + kept + n <= provider.max_tokens:
                current, total = [current[-1], piece], kept + n
            else:
                current, total = [piece], n
        else:
            current.append(piece)
            total += n
    if current:
        chunks.append("\n\n".join(current))
    logger.debug("Chunked %d chars into %d chunks (max_tokens=%d)", len(text), len(chunks), provider.max_tokens)
    return chunks


def _sections(text: str) -> list[tuple[str, int | None, list[str]]]:
    """Group cleaned body units under their markdown heading path, e.g. "Handbook > Leave",
    with the page they start on (None for text without PAGE_BREAK markers)."""
    # headings glued to their paragraph (no blank line) become their own unit
    text = _HEADING_LINE.sub(lambda m: f"\n\n{m.group(0).strip()}\n\n", text)
    page = 1 if PAGE_BREAK in text else None
    text = text.replace(PAGE_BREAK, f"\n\n{PAGE_BREAK}\n\n")
    path: list[tuple[int, str]] = []
    sections, body = [], []
    body_page = page

    def flush():
        if body:
            sections.append((" > ".join(t for _, t in path), body_page, body.copy()))
            body.clear()

    for raw in _BLANK_LINE.split(text.strip()):
        if raw.strip() == PAGE_BREAK:
            # ponytail: a page break closes the section so every chunk maps to exactly one page
            # (citation links open that page); costs a smaller chunk at page ends.
            flush()
            page += 1
            continue
        if not body:
            body_page = page
        m = _HEADING.match(raw.strip())
        if m:  # parsed on the raw unit, before any cleaning
            flush()
            level = len(m.group(1))
            path = [p for p in path if p[0] < level] + [(level, _clean_text(m.group(2)))]
        elif unit := _clean_text(raw):
            body.append(unit)
    flush()
    return sections


def chunk_sections(text: str, provider, max_tokens: int | None = None, title: str = "") -> list[dict]:
    """Chunk each heading section separately (chunks never straddle sections), prefixing
    every chunk with its heading path so embeddings, BM25 and the LLM see its context.
    `title` (the document name) leads that prefix, so a question naming "3M 2018" can match
    chunks that never repeat it; the stored "heading" stays the bare heading path.
    `max_tokens` is the target size, capped at the provider's hard limit."""
    budget = min(max_tokens or provider.max_tokens, provider.max_tokens)
    results = []
    for heading, page, units in _sections(text):
        prefix = " > ".join(p for p in (title, heading) if p)
        header = f"{prefix}\n\n" if prefix else ""
        header_tokens = provider.count_tokens(header) if header else 0
        if header_tokens > budget // 2:  # absurd heading: keep it as metadata only
            header, header_tokens = "", 0
        room = SimpleNamespace(count_tokens=provider.count_tokens, max_tokens=budget - header_tokens)
        for c in chunk("\n\n".join(units), room):
            results.append({"content": header + c, "heading": heading, "page": page,
                            "token_count": provider.count_tokens(header + c)})
    logger.info("Chunked %d chars into %d chunks (target %d tokens)", len(text), len(results), budget)
    return results

