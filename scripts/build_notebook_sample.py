"""Build the playground notebook's ready-made report: five pages of AMD's 2022 10-K, read twice, cut three ways.

Run from the site repo with the lab's venv (it has Docling, pypdfium2, onnxruntime, tokenizers):
    ../RAG_playground_Entreprise/.venv/Scripts/python scripts/build_notebook_sample.py          # build
    ../RAG_playground_Entreprise/.venv/Scripts/python scripts/build_notebook_sample.py --check  # assert the output

Everything runs on the CPU. Readings: "browser" is pypdfium2's text layer (the offline stand-in for pdf.js),
"docling" is the lab's Docling converter. Both are cut by the site's own chunker (api/_lib), so they equal
/api/chunk in pages mode, and embedded with the browser's own model file (Xenova/bge-small-en-v1.5,
onnx/model_quantized.onnx, CLS pooling then L2 norm, as transformers.js feature-extraction does).
Saved answers: the site's /api/answer prompt and model, called once per question (plan off, see SAVED) and
cached under the lab's eval/runs/notebook_sample/, so a rerun makes no call. The lab venv has no google-genai,
so each call runs in the site's own .venv (`--call`), with the key passed in that child's environment only.
"""
import os

os.environ["CUDA_VISIBLE_DEVICES"] = ""  # the GPU is busy elsewhere: nothing here may load onto it

import argparse
import base64
import gzip
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
LAB = SITE.parent / "RAG_playground_Entreprise"
OUT = SITE / "public" / "playground" / "sample"
CACHE = LAB / "eval" / "runs" / "notebook_sample"
FB = LAB / "eval" / "data" / "financebench"
SITE_PYTHON = SITE / ".venv" / "Scripts" / "python.exe"
sys.path.insert(0, str(SITE / "api"))

DOC = "AMD_2022_10K"
SOURCE = "https://ir.amd.com/sec-filings/content/0000002488-23-000047/0000002488-23-000047.pdf"
TITLE = "AMD 2022 annual report (Form 10-K), five pages"
PAGES0 = [3, 11, 42, 47, 55]  # FinanceBench's evidence_page_num is 0-based (checked against pypdfium2)
QIDS = ["financebench_id_00995", "financebench_id_00757", "financebench_id_01198",
        "financebench_id_00563", "financebench_id_00222"]
SIZES = (128, 256, 512)
DIM = 384
# the notebook's default setting is plan on; the saved answers run with plan off: the first /api/rewrite call
# failed (a Gemini ServerError), and plan on for five questions needs ten calls, the whole budget
SAVED = {"size": 256, "mode": "hybrid", "plan": False, "passages": 3}
MAX_CALLS = 10
HF_REPO, HF_MODEL, HF_TOKENIZER = "Xenova/bge-small-en-v1.5", "onnx/model_quantized.onnx", "tokenizer.json"
MODEL_BYTES = 34_014_426
QUERY_PREFIX = "Represent this sentence for searching relevant passages: "  # src/lib/playground/embedder.ts
PAGE_BREAK = "<!-- page-break -->"


def join_pages(pages: list[str]) -> str:  # src/lib/playground/read.ts joinPages
    return f"\n\n{PAGE_BREAK}\n\n".join(pages)


def browser_text() -> str:
    import pypdfium2 as pdfium
    pdf = pdfium.PdfDocument(FB / "pdfs" / f"{DOC}.pdf")
    # pdf.js trims each page and breaks lines with \n; pypdfium2 gives \r\n
    return join_pages([pdf[i].get_textpage().get_text_range().replace("\r\n", "\n").replace("\r", "\n").strip()
                       for i in PAGES0])


def excerpt_pdf() -> Path:
    import pypdfium2 as pdfium
    path = CACHE / f"{DOC}_excerpt.pdf"
    if not path.exists():
        src, dst = pdfium.PdfDocument(FB / "pdfs" / f"{DOC}.pdf"), pdfium.PdfDocument.new()
        dst.import_pages(src, PAGES0)
        dst.save(path)
    return path


def docling_text() -> str:
    path = CACHE / f"{DOC}_docling.md"
    if path.exists():
        return path.read_text(encoding="utf-8")
    import time
    from docling.datamodel.accelerator_options import AcceleratorDevice, AcceleratorOptions
    from docling.datamodel.base_models import InputFormat
    from docling.datamodel.pipeline_options import HeadingHierarchyOptions, PdfPipelineOptions, RapidOcrOptions
    from docling.document_converter import DocumentConverter, PdfFormatOption
    # the lab's options (app/chunking.py _docling), with the CPU forced
    pdf = PdfPipelineOptions(
        artifacts_path=LAB / "models" / "docling", enable_remote_services=False, do_ocr=True,
        ocr_options=RapidOcrOptions(rapidocr_params={"Global.log_level": "error"}), do_table_structure=True,
        heading_hierarchy_options=HeadingHierarchyOptions(enabled=True),
        accelerator_options=AcceleratorOptions(device=AcceleratorDevice.CPU))
    start = time.perf_counter()
    conv = DocumentConverter(format_options={InputFormat.PDF: PdfFormatOption(pipeline_options=pdf)})
    text = conv.convert(str(excerpt_pdf())).document.export_to_markdown(page_break_placeholder=PAGE_BREAK)
    print(f"docling: {time.perf_counter() - start:.1f} s on CPU, {len(text):,} chars")
    path.write_text(text, encoding="utf-8")
    return text


def cut(text: str, size: int) -> list[dict]:
    """/api/chunk pages mode, record for record (content renamed text)."""
    from types import SimpleNamespace
    from _lib.chunking import chunk_sections
    from _lib.wordpiece import count_tokens
    provider = SimpleNamespace(count_tokens=count_tokens, max_tokens=size)
    return [{"text": c["content"], "page": c["page"], "tokens": count_tokens(c["content"])}
            for c in chunk_sections(text, provider, max_tokens=size)]


class Embedder:
    """transformers.js 4.3.1 feature-extraction, pooling "cls", normalize: tokenizer with padding and truncation,
    last_hidden_state[:, 0], L2 norm. Batches of 8, as embed.worker.ts sends them."""

    def __init__(self):
        import onnxruntime as ort
        from huggingface_hub import hf_hub_download
        from tokenizers import Tokenizer
        hf = LAB / "models" / "hf"
        model = hf_hub_download(HF_REPO, HF_MODEL, cache_dir=hf)
        assert os.path.getsize(model) == MODEL_BYTES, "not the browser's model file"
        self.tok = Tokenizer.from_file(hf_hub_download(HF_REPO, HF_TOKENIZER, cache_dir=hf))
        self.tok.enable_truncation(512)
        self.tok.enable_padding()
        self.sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.sess.get_inputs()}

    def __call__(self, texts: list[str]):
        import numpy as np
        out = []
        for i in range(0, len(texts), 8):
            enc = self.tok.encode_batch(texts[i:i + 8])
            feed = {"input_ids": np.array([e.ids for e in enc], dtype=np.int64),
                    "attention_mask": np.array([e.attention_mask for e in enc], dtype=np.int64),
                    "token_type_ids": np.array([e.type_ids for e in enc], dtype=np.int64)}
            cls = self.sess.run(None, {k: v for k, v in feed.items() if k in self.inputs})[0][:, 0]
            out.append(cls / np.linalg.norm(cls, axis=1, keepdims=True))
        return np.concatenate(out).astype(np.float32)


def f16(vectors) -> str:
    return base64.b64encode(vectors.astype("<f2").tobytes()).decode("ascii")


def unf16(s: str):
    import numpy as np
    return np.frombuffer(base64.b64decode(s), dtype="<f2").astype(np.float32)


# --- the browser's retrieval (src/lib/playground/bm25.ts, search.ts), to pick the saved answers' passages ---

def tokenize(text: str) -> list[str]:
    import re
    return [t for t in re.split(r"[\W_]+", text.lower()) if t]


def bm25_search(texts: list[str], query: str, k: int, k1=1.2, b=0.75) -> list[tuple[int, float]]:
    import math
    from collections import Counter
    toks = [tokenize(t) for t in texts]
    tf = [Counter(t) for t in toks]
    avg = sum(map(len, toks)) / (len(texts) or 1)
    df = Counter(w for m in tf for w in m)
    n, hits = len(texts), []
    for i in range(n):
        s = 0.0
        for w in set(tokenize(query)):
            if f := tf[i].get(w):
                idf = math.log(1 + (n - df[w] + 0.5) / (df[w] + 0.5))
                s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * len(toks[i]) / avg))
        if s > 0:
            hits.append((i, s))
    return sorted(hits, key=lambda h: (-h[1], h[0]))[:k]


def candidates(texts, vectors, query: str, qvec, k=20) -> list[int]:
    """Hybrid mode: RRF of the vector list (weight 1) and BM25 (weight 0.1), rrfK 60."""
    sims = vectors @ qvec
    vec = sorted(range(len(texts)), key=lambda i: (-sims[i], i))[:k]
    score: dict[int, float] = {}
    for w, ranking in ((1, vec), (0.1, [i for i, _ in bm25_search(texts, query, k)])):
        for r, i in enumerate(ranking):
            score[i] = score.get(i, 0) + w / (60 + r + 1)
    return sorted(score, key=lambda i: (-score[i], i))[:k]


def merge(rankings: list[list[int]], limit: int) -> list[int]:
    seen, out = set(), []
    for r in range(max(map(len, rankings), default=0)):
        for ranking in rankings:
            if r < len(ranking) and ranking[r] not in seen and len(out) < limit:
                seen.add(ranking[r])
                out.append(ranking[r])
    return out


# --- Gemini, through the site's own functions ---

def call_child(kind: str) -> None:
    """--call: runs in the site's .venv. Prompt on stdin, the model's text on stdout; key from the env."""
    from answer import MODEL
    from _lib import gemini as g
    from _lib.gemini import answer
    # the live 15 s deadline came back 504 DEADLINE_EXCEEDED three times on 2026-10-26; the prompt, model and
    # generation config stay the site's, only the wait is longer
    g.GEN_TIMEOUT_MS = 60_000
    key, prompt = os.environ.pop("NOTEBOOK_GEMINI_KEY", ""), sys.stdin.read()
    try:
        text = answer(key, prompt, MODEL)
    except Exception as e:  # never echo the error: it can contain the key
        sys.exit(f"gemini failed: {type(e).__name__} {getattr(e, 'code', '')} {getattr(e, 'status', '')}")
    sys.stdout.buffer.write(text.encode("utf-8"))


def gemini(kind: str, qid: str, prompt: str) -> str:
    path = CACHE / f"gemini_{kind}_{qid}.json"
    if path.exists():
        cached = json.loads(path.read_text(encoding="utf-8"))
        assert cached["prompt"] == prompt, f"{path.name}: the prompt changed since it was cached; delete it to call again"
        return cached["text"]
    log = CACHE / "gemini_calls.log"  # every attempt, cached or failed, counts against MAX_CALLS
    made = len(log.read_text().splitlines()) if log.exists() else 0
    if made >= MAX_CALLS:
        sys.exit(f"{made} Gemini calls already made, the cap is {MAX_CALLS}: stopping")
    from dotenv import dotenv_values
    key = dotenv_values(LAB / ".env").get("GEMINI_API_KEY") or sys.exit("GEMINI_API_KEY missing from the lab's .env")
    with log.open("a") as f:
        f.write(f"{date.today()} {kind} {qid}\n")
    run = subprocess.run([str(SITE_PYTHON), __file__, "--call", kind], input=prompt.encode("utf-8"),
                         capture_output=True, env={**os.environ, "NOTEBOOK_GEMINI_KEY": key}, cwd=SITE)
    if run.returncode != 0:
        sys.exit(f"{kind} {qid}: {run.stderr.decode('utf-8', 'replace').strip().splitlines()[-1:]}")
    text = run.stdout.decode("utf-8")
    if not text.strip():
        sys.exit(f"{kind} {qid}: empty reply")
    path.write_text(json.dumps({"prompt": prompt, "text": text, "date": str(date.today())}, ensure_ascii=False),
                    encoding="utf-8")
    return text


def build() -> None:
    import numpy as np
    from answer import MODEL, build_prompt
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    rows = {r["financebench_id"]: r for r in map(json.loads, (FB / "data" / "financebench_open_source.jsonl")
                                                  .read_text(encoding="utf-8").splitlines())}
    meta = {"title": TITLE, "source": SOURCE, "pages": [p + 1 for p in PAGES0], "readings": ["browser", "docling"]}
    embed = Embedder()
    readings = {"browser": browser_text(), "docling": docling_text()}
    libs = {}
    for reading, text in readings.items():
        for size in SIZES:
            chunks = cut(text, size)
            vectors = embed([c["text"] for c in chunks])
            vectors = unf16(f16(vectors)).reshape(-1, DIM)  # search what the browser decodes
            libs[reading, size] = chunks, vectors
            write(OUT / f"{reading}-{size}.json", {"size": size, "chunks": chunks, "vectors": f16(vectors)})

    # saved answers on SAVED, browser reading (the one the notebook opens on)
    chunks, vectors = libs["browser", SAVED["size"]]
    texts = [c["text"] for c in chunks]
    questions = []
    for qid in QIDS:
        r = rows[qid]
        qvec = embed([QUERY_PREFIX + r["question"]])[0]
        picked = merge([candidates(texts, vectors, r["question"], qvec)], SAVED["passages"])  # plan off: one search
        # the page sent is the report's own page (meta.pages), as a citation shows it
        passages = [{"text": chunks[i]["text"], "page": meta["pages"][chunks[i]["page"] - 1]} for i in picked]
        text = gemini("answer", qid, build_prompt(r["question"].strip(), passages))
        cached = json.loads((CACHE / f"gemini_answer_{qid}.json").read_text(encoding="utf-8"))
        questions.append({
            "id": qid, "question": r["question"], "reference": r["answer"],
            "pages": sorted({e["evidence_page_num"] + 1 for e in r["evidence"]}), "vector": f16(qvec),
            "saved": {"setting": SAVED, "answer": text, "model": MODEL, "date": cached["date"]}})
        print(f"{qid}: passages {picked}, pages {[p['page'] for p in passages]}")
    write(OUT / "meta.json", meta)
    write(OUT / "questions.json", questions)
    check()


def write(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def check() -> None:
    import numpy as np
    from chunk import handle
    load = lambda name: json.loads((OUT / name).read_text(encoding="utf-8"))  # noqa: E731
    meta, questions = load("meta.json"), load("questions.json")
    assert meta["readings"] == ["browser", "docling"] and len(meta["pages"]) <= 5
    assert 3 <= len(questions) <= 5
    for q in questions:
        assert q["pages"] and set(q["pages"]) <= set(meta["pages"]), f"{q['id']}: evidence {q['pages']} not in {meta['pages']}"
        assert q["saved"]["answer"].strip() and q["saved"]["setting"] == SAVED
        v = unf16(q["vector"])
        assert v.size == DIM and abs(np.linalg.norm(v) - 1) <= 1e-3, q["id"]
    for reading in meta["readings"]:
        for size in SIZES:
            lib = load(f"{reading}-{size}.json")
            n = len(lib["chunks"])
            v = unf16(lib["vectors"])
            assert lib["size"] == size and n and v.size == n * DIM, f"{reading}-{size}: {v.size} values for {n} chunks"
            norms = np.linalg.norm(v.reshape(n, DIM), axis=1)
            assert np.all(np.abs(norms - 1) <= 1e-3), f"{reading}-{size}: norm off by {np.abs(norms - 1).max():.2e}"
            assert all(1 <= c["page"] <= len(meta["pages"]) for c in lib["chunks"]), f"{reading}-{size}: page out of range"
    status, body = handle({"text": browser_text(), "sizes": [256], "pages": True}, {}, None)
    want = [{"text": c["content"], "page": c["page"], "tokens": c["tokens"]} for c in body["sizes"][0]["chunks"]]
    assert status == 200 and load("browser-256.json")["chunks"] == want, "browser-256.json differs from /api/chunk"
    raw = gz = 0
    for path in sorted(OUT.glob("*.json")):
        data = path.read_bytes()
        r, g = len(data), len(gzip.compress(data, 9))
        raw, gz = raw + r, gz + g
        print(f"  {path.name:20} {r:>9,} B raw  {g:>8,} B gzip")
    print(f"  {'total':20} {raw:>9,} B raw  {gz:>8,} B gzip")
    assert gz <= 1_500_000, "over 1.5 MB as served"
    print("OK")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--call", choices=["answer"])
    a = ap.parse_args()
    call_child(a.call) if a.call else check() if a.check else build()
