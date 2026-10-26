"""POST /api/answer: Gemini answers a question from the passages the visitor's browser sends, citing them as [n].

The instructions are the lab's (app/retrieval.py). The site's keys count on their own daily counters ("gen-answer"),
apart from /api/rewrite's: the two caps together must stay under the model's free requests per day (one quota per
model per project, both use this model); a visitor may send their own key in X-Gemini-Key. Neither the key nor the passages are ever logged. The question and the passages
are capped so the function cannot serve as a general Gemini proxy.
"""
import logging
import os
import sys
import time
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.http import MSG_FAILED, Refused, log_call, pool_from_env, read_json, send_json, take_key  # noqa: E402
from _lib.quota import KeyPool  # noqa: E402
from _lib.trail import body_chars, pool_store, record  # noqa: E402

logging.basicConfig(level=logging.INFO)

MODEL = "gemini-3.5-flash-lite"
MAX_QUESTION = 500
MAX_PASSAGES = 5
MAX_PASSAGE = 4000
CLIENT_CAP = 30
CAP_PER_KEY = 200  # with REWRITE_DAILY_CAP_PER_KEY, under the model's free daily requests; set from AI Studio's quota page

RAG_INSTRUCTIONS = (
    "Answer using only the context below. Cite the sources you use as [n]. "
    "If the context does not contain the answer, say you don't know."
)


def build_prompt(question: str, passages: list[dict]) -> str:
    context = "\n\n".join(
        f"[{i}] (page {p['page']})\n{p['text']}" if p["page"] is not None else f"[{i}]\n{p['text']}"
        for i, p in enumerate(passages, 1))
    return (f"{RAG_INSTRUCTIONS}\n\nContext:\n{context}\n\nQuestion: {question}\n\n"
            "Cite the passages you use as [1], [2]. If the context does not answer, say so.")


def _request(body: dict) -> tuple[str, list[dict]] | None:
    question, passages = body.get("question"), body.get("passages")
    if not isinstance(question, str) or not 1 <= len(question.strip()) <= MAX_QUESTION:
        return None
    if not isinstance(passages, list) or not 1 <= len(passages) <= MAX_PASSAGES:
        return None
    clean = []
    for p in passages:
        if not isinstance(p, dict) or not isinstance(p.get("text"), str) or not 1 <= len(p["text"]) <= MAX_PASSAGE:
            return None
        page = p.get("page")
        if page is not None and (not isinstance(page, int) or isinstance(page, bool)):
            return None
        clean.append({"text": p["text"], "page": page})
    return question.strip(), clean


def handle(body: dict, headers: dict, pool: KeyPool | None, answer_fn, client_cap: int = CLIENT_CAP) -> tuple[int, dict]:
    req = _request(body)
    if req is None:
        return 400, {"error": f"Send a question up to {MAX_QUESTION} characters and 1 to {MAX_PASSAGES} passages "
                              f"of up to {MAX_PASSAGE:,} characters."}
    question, passages = req

    try:
        key, source = take_key(headers, pool, client_cap)
    except Refused as r:
        return r.status, r.payload

    prompt = build_prompt(question, passages)
    start = time.perf_counter()
    try:
        text = answer_fn(key, prompt)
    except Exception as e:  # any SDK, network or key failure: never echo it, it can contain the key
        log_call(MODEL, "answer_demo", f"error:{type(e).__name__}", source, len(prompt), round(1000 * (time.perf_counter() - start)))
        return 502, {"error": MSG_FAILED}
    ms = round(1000 * (time.perf_counter() - start))
    if not text.strip():  # a blocked or cut-off generation: nothing to show, so fail like any other model failure
        log_call(MODEL, "answer_demo", "error:empty", source, len(prompt), ms)
        return 502, {"error": MSG_FAILED}
    log_call(MODEL, "answer_demo", "ok", source, len(prompt), ms)

    return 200, {"model": MODEL, "answer": text, "source": "own" if source == "own" else "site"}


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        from _lib.gemini import answer

        body = read_json(self)
        pool = pool_from_env("gen-answer", "ANSWER_DAILY_CAP_PER_KEY", CAP_PER_KEY)
        if body is None:
            status, payload = 400, {"error": "Send JSON like {\"question\": \"...\", \"passages\": [{\"text\": \"...\", \"page\": 1}]}."}
        else:
            status, payload = handle(
                body, dict(self.headers), pool,
                lambda key, prompt: answer(key, prompt, MODEL),
                int(os.environ.get("ANSWER_CLIENT_DAILY_CAP", str(CLIENT_CAP))))
        record(pool_store(pool), dict(self.headers), "answer", status, payload.get("source"), body_chars(self.headers, 16_384))
        send_json(self, status, payload)
