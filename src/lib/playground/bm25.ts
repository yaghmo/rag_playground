import type { Hit } from "./types";

export function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Okapi BM25 over a fixed list of passages; a passage matches when it has any query term. */
export class Bm25 {
  private tf: Map<string, number>[];
  private len: number[];
  private df = new Map<string, number>();
  private avg: number;

  constructor(texts: string[], private k1 = 1.2, private b = 0.75) {
    const toks = texts.map(tokenize);
    this.len = toks.map((t) => t.length);
    this.avg = this.len.reduce((a, n) => a + n, 0) / (texts.length || 1);
    this.tf = toks.map((t) => {
      const m = new Map<string, number>();
      for (const w of t) m.set(w, (m.get(w) ?? 0) + 1);
      return m;
    });
    for (const m of this.tf) for (const w of m.keys()) this.df.set(w, (this.df.get(w) ?? 0) + 1);
  }

  /** Top `k` chunks with score > 0, ties by lower chunk index. `allowed` limits the chunks searched. */
  search(query: string, k: number, allowed?: Set<number>): Hit[] {
    const terms = [...new Set(tokenize(query))];
    const n = this.tf.length;
    const hits: Hit[] = [];
    for (let i = 0; i < n; i++) {
      if (allowed && !allowed.has(i)) continue;
      let score = 0;
      for (const w of terms) {
        const f = this.tf[i].get(w);
        if (!f) continue;
        const df = this.df.get(w)!;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        score += (idf * f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * this.len[i]) / this.avg));
      }
      if (score > 0) hits.push({ chunk: i, score });
    }
    return hits.sort((a, b) => b.score - a.score || a.chunk - b.chunk).slice(0, k);
  }
}
