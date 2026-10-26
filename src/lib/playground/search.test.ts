import { describe, expect, it } from "vitest";
import { Bm25 } from "./bm25";
import { candidates, fuse, merge, vectorSearch } from "./search";
import type { Library } from "./types";

const h = (chunk: number, score = 1) => ({ chunk, score });

/** Three unit vectors in the first three dimensions of a 384-wide row. */
function lib(): Library {
  const vectors = new Float32Array(3 * 384);
  vectors[0] = 1; vectors[384 + 1] = 1; vectors[768 + 2] = 1;
  const chunks = ["a", "b", "c"].map((text, i) => ({ doc: 0, page: i, text, tokens: 1 }));
  return { size: 256, docs: [{ name: "d", title: "D", kind: "report" }], chunks, vectors };
}

describe("search", () => {
  it("fuse puts a chunk found by both lists first, summing both terms", () => {
    const out = fuse([h(7)], [h(3), h(7)], 5);
    expect(out.map((x) => x.chunk)).toEqual([7, 3]);
    expect(out[0].score).toBeCloseTo(0.1 / 61 + 1 / 62, 10);
    expect(out[1].score).toBeCloseTo(1 / 61, 10);
  });

  it("merge round-robins by rank and drops duplicates", () => {
    expect(merge([[h(1), h(2), h(3)], [h(2), h(4)]], 3).map((x) => x.chunk)).toEqual([1, 2, 4]);
  });

  it("vectorSearch returns the nearest chunk first, ties by lower index", () => {
    const q = new Float32Array(384);
    q[1] = 1;
    expect(vectorSearch(lib(), q, 3)[0].chunk).toBe(1);
    expect(vectorSearch(lib(), new Float32Array(384), 3).map((x) => x.chunk)).toEqual([0, 1, 2]);
  });

  it("vectorSearch respects the allowed set", () => {
    const q = new Float32Array(384);
    q[1] = 1;
    expect(vectorSearch(lib(), q, 3, new Set([0, 2])).map((x) => x.chunk)).toEqual([0, 2]);
  });

  it("candidates follows the mode", () => {
    const l = lib();
    const bm = new Bm25(["alpha", "beta", "gamma"]);
    const q = new Float32Array(384);
    q[2] = 1;
    expect(candidates(l, bm, "alpha", q, "keyword").map((x) => x.chunk)).toEqual([0]);
    expect(candidates(l, bm, "alpha", q, "meaning")[0].chunk).toBe(2);
    expect(candidates(l, bm, "alpha", q, "hybrid").map((x) => x.chunk).slice(0, 2)).toEqual([0, 2]);
  });
});
