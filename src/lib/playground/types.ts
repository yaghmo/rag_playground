export type Size = 128 | 256 | 512;
export type Mode = "keyword" | "meaning" | "hybrid";

/** One document's passages and their vectors, as the browser holds them. */
export interface Library {
  size: Size;
  docs: { name: string; title: string; kind: "report" | "page" }[];
  chunks: { doc: number; page: number | null; text: string; tokens: number }[];
  /** n x 384, row-major, each row normalized. */
  vectors: Float32Array;
}

export interface PlannedSearch { query: string; documents: string[]; hints: string }
export interface Hit { chunk: number; score: number }

export interface Settings { size: Size; mode: Mode; plan: boolean; passages: 1 | 2 | 3 | 5 }
