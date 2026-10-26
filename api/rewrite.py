"""POST /api/rewrite: a conversation and its follow-up, turned by Gemini into standalone searches.

The prompt and the parser are the lab's planner (api/_lib/planner.py), with the model of the measured run. The
site's keys count on their own daily counters ("gen-rewrite"), apart from the embedding demo's and the answer's; a visitor may send their
own key in X-Gemini-Key. Neither the key nor the conversation is ever logged.
"""
import logging
import os
import sys
import time
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _lib.http import MSG_FAILED, Refused, log_call, pool_from_env, read_json, send_json, take_key  # noqa: E402
from _lib.planner import SCHEMA, build_prompt, parse  # noqa: E402
from _lib.quota import KeyPool  # noqa: E402
from _lib.trail import body_chars, pool_store, record  # noqa: E402

logging.basicConfig(level=logging.INFO)

MODEL = "gemini-3.5-flash-lite"
MAX_TURNS = 6
MAX_CHARS = 2000  # the whole conversation, follow-up included
CLIENT_CAP = 20
CAP_PER_KEY = 80  # with ANSWER_DAILY_CAP_PER_KEY, under the model's free daily requests; set from AI Studio's quota page


def _conversation(body: dict) -> tuple[list[dict], str] | None:
    history, follow_up = body.get("history", []), body.get("followUp")
    if not isinstance(follow_up, str) or not follow_up.strip() or not isinstance(history, list) or len(history) > MAX_TURNS:
        return None
    turns = []
    for t in history:
        if not isinstance(t, dict) or t.get("role") not in ("user", "assistant") or not isinstance(t.get("content"), str):
            return None
        turns.append({"role": t["role"], "content": t["content"]})
    if sum(len(t["content"]) for t in turns) + len(follow_up) > MAX_CHARS:
        return None
    return turns, follow_up.strip()


def handle(body: dict, headers: dict, pool: KeyPool | None, complete_fn, client_cap: int = CLIENT_CAP) -> tuple[int, dict]:
    conv = _conversation(body)
    if conv is None:
        return 400, {"error": f"Send up to {MAX_TURNS} turns and a follow-up, {MAX_CHARS:,} characters in all."}
    turns, follow_up = conv

    try:
        key, source = take_key(headers, pool, client_cap)
    except Refused as r:
        return r.status, r.payload

    prompt = build_prompt(turns + [{"role": "user", "content": follow_up}])
    start = time.perf_counter()
    try:
        reply = complete_fn(key, prompt)
    except Exception as e:  # any SDK, network or key failure: never echo it, it can contain the key
        log_call(MODEL, "rewrite_demo", f"error:{type(e).__name__}", source, len(prompt), round(1000 * (time.perf_counter() - start)))
        return 502, {"error": MSG_FAILED}
    log_call(MODEL, "rewrite_demo", "ok", source, len(prompt), round(1000 * (time.perf_counter() - start)))

    searches = [{"query": s["query"], "hints": s["hints"]} for s in parse(reply, follow_up)]
    return 200, {"model": MODEL, "searches": searches, "source": "own" if source == "own" else "site"}


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        from _lib.gemini import complete

        body = read_json(self)
        pool = pool_from_env("gen-rewrite", "REWRITE_DAILY_CAP_PER_KEY", CAP_PER_KEY)
        if body is None:
            status, payload = 400, {"error": "Send JSON like {\"history\": [...], \"followUp\": \"...\"}."}
        else:
            status, payload = handle(
                body, dict(self.headers), pool,
                lambda key, prompt: complete(key, prompt, MODEL, SCHEMA),
                int(os.environ.get("REWRITE_CLIENT_DAILY_CAP", str(CLIENT_CAP))))
        record(pool_store(pool), dict(self.headers), "rewrite", status, payload.get("source"), body_chars(self.headers, 16_384))
        send_json(self, status, payload)
