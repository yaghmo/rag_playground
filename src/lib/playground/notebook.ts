import type { Bm25 } from "./bm25";
import { candidates, merge } from "./search";
import type { Library, Settings } from "./types";

/** `MSG_CLIENT` from `api/_lib/http.py`: the 429 that means this visitor, not the site, is out of runs. */
export const MSG_CLIENT = "You used today's free runs. Try again tomorrow, or use your own key.";

export type LiveState = "ok" | "capped" | "window" | "client" | "failed" | "unavailable" | "tooLong" | "offline";

export function stateOf(status: number, error?: string): LiveState {
  if (status === 200) return "ok";
  if (status === 429) return error === MSG_CLIENT ? "client" : "capped";
  if (status === 403) return "window";
  if (status === 502) return "failed";
  if (status === 400) return "tooLong"; // the passages sent: the page checks everything else before it asks
  if (status === 0) return "offline"; // the request never reached the site
  return "unavailable"; // 503, and any status the API does not send
}

/** One search per planned query, merged round-robin, the first `settings.passages`. `rank` is 1-based among the 20 candidates of the first query that found the passage. */
export function retrieve(
  lib: Library, bm25: Bm25, queries: { text: string; vector: Float32Array }[], settings: Settings,
): { chunk: number; rank: number }[] {
  const rankings = queries.map((q) => candidates(lib, bm25, q.text, q.vector, settings.mode, 20));
  const rank = new Map<number, number>();
  for (const r of rankings) r.forEach((h, i) => { if (!rank.has(h.chunk)) rank.set(h.chunk, i + 1); });
  return merge(rankings, settings.passages).map((h) => ({ chunk: h.chunk, rank: rank.get(h.chunk)! }));
}

/** Splits an answer on `[n]`; only an n among the `sent` passages becomes a citation, anything else stays text. */
export function parseCitations(answer: string, sent: number): { text: string; cite?: number }[] {
  const out: { text: string; cite?: number }[] = [];
  const plain = (t: string) => {
    if (!t) return;
    const last = out[out.length - 1];
    if (last && last.cite === undefined) last.text += t;
    else out.push({ text: t });
  };
  let at = 0;
  for (const m of answer.matchAll(/\[(\d+)\]/g)) {
    plain(answer.slice(at, m.index));
    const n = Number(m[1]);
    if (n >= 1 && n <= sent) out.push({ text: m[0], cite: n });
    else plain(m[0]);
    at = m.index + m[0].length;
  }
  plain(answer.slice(at));
  return out;
}

/** Runs one job at a time that counts: a new run aborts the previous, whose result is dropped as `undefined`. */
export class Runner {
  private current?: AbortController;

  async run<T>(job: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    this.current?.abort();
    const ctl = new AbortController();
    this.current = ctl;
    try {
      const value = await job(ctl.signal);
      return ctl.signal.aborted ? undefined : value;
    } catch (e) {
      if (ctl.signal.aborted) return undefined;
      throw e;
    }
  }
}

const MAX_PASSAGE = 4000; // api/answer.py MAX_PASSAGE, in characters

/**
 * The passages trimmed so the /api/answer body fits `maxBytes` of UTF-8: each capped at 4,000 characters, then the
 * longest cut first, every passage keeping at least one character. Order and pages are kept.
 */
export function fitPassages<P extends { text: string; page: number | null }>(passages: P[], question: string, maxBytes: number): P[] {
  const enc = new TextEncoder();
  const size = (ps: P[]) => enc.encode(JSON.stringify({ question, passages: ps })).length;
  const out = passages.map((p) => ({ ...p, text: p.text.slice(0, MAX_PASSAGE) }));
  for (let over = size(out) - maxBytes; over > 0; over = size(out) - maxBytes) {
    const i = out.reduce((best, p, j) => (enc.encode(p.text).length > enc.encode(out[best].text).length ? j : best), 0);
    const t = out[i].text;
    if (t.length <= 1) break; // nothing left to cut: the question alone is too long, and the server will say so
    // a character is 1 to 6 bytes in the JSON (an escape at most): cutting over/6 never cuts more than needed
    out[i] = { ...out[i], text: t.slice(0, Math.max(1, t.length - Math.max(1, Math.ceil(over / 6)))) };
  }
  return out;
}
