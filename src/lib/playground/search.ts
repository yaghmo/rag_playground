import type { Bm25 } from "./bm25";
import type { Hit, Library, Mode } from "./types";

const DIM = 384;

/** Dot product of the query with every passage (vectors are normalized, so this is the similarity). */
export function vectorSearch(lib: Library, q: Float32Array, k: number, allowed?: Set<number>): Hit[] {
  const n = lib.chunks.length;
  const hits: Hit[] = [];
  for (let i = 0; i < n; i++) {
    if (allowed && !allowed.has(i)) continue;
    let s = 0;
    for (let d = 0; d < DIM; d++) s += lib.vectors[i * DIM + d] * q[d];
    hits.push({ chunk: i, score: s });
  }
  return hits.sort((a, b) => b.score - a.score || a.chunk - b.chunk).slice(0, k);
}

/** Reciprocal rank fusion: the vector list counts fully, BM25 at `bm25Weight`. Rank = position + 1. */
export function fuse(bm25: Hit[], vec: Hit[], k: number, rrfK = 60, bm25Weight = 0.1): Hit[] {
  const score = new Map<number, number>();
  const add = (hits: Hit[], w: number) =>
    hits.forEach((h, i) => score.set(h.chunk, (score.get(h.chunk) ?? 0) + w / (rrfK + i + 1)));
  add(vec, 1);
  add(bm25, bm25Weight);
  return [...score].map(([chunk, s]) => ({ chunk, score: s }))
    .sort((a, b) => b.score - a.score || a.chunk - b.chunk).slice(0, k);
}

/** The passages a search mode puts forward, before any cut to the number sent. */
export function candidates(
  lib: Library, bm25: Bm25, text: string, vector: Float32Array, mode: Mode, k = 20, allowed?: Set<number>,
): Hit[] {
  if (mode === "keyword") return bm25.search(text, k, allowed);
  const vec = vectorSearch(lib, vector, k, allowed);
  return mode === "meaning" ? vec : fuse(bm25.search(text, k, allowed), vec, k);
}

/** Round-robin by rank across the rankings, a chunk kept once, as the lab's `app/planner.py:merge`. */
export function merge(rankings: Hit[][], limit: number): Hit[] {
  const seen = new Set<number>();
  const out: Hit[] = [];
  const depth = Math.max(0, ...rankings.map((r) => r.length));
  for (let r = 0; r < depth && out.length < limit; r++) {
    for (const ranking of rankings) {
      const h = ranking[r];
      if (!h || seen.has(h.chunk) || out.length >= limit) continue;
      seen.add(h.chunk);
      out.push(h);
    }
  }
  return out;
}
