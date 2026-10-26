import { describe, expect, it } from "vitest";
import { Bm25, tokenize } from "./bm25";

const texts = ["cash flow statement", "balance sheet total assets", "total assets of 3M"];

describe("bm25", () => {
  const bm = new Bm25(texts);
  it("matches any query term, shorter chunk first", () => {
    expect(bm.search("total assets", 3).map((h) => h.chunk)).toEqual([1, 2]); // both 4 tokens, so the tie goes to the lower chunk
  });
  it("returns nothing for an unknown word", () => {
    expect(bm.search("goodwill", 3)).toEqual([]);
  });
  it("respects the allowed set", () => {
    expect(bm.search("total", 3, new Set([2])).map((h) => h.chunk)).toEqual([2]);
  });
  it("tokenizes lowercase on non letters and digits", () => {
    expect(tokenize("3M's FY2018 Capex!")).toEqual(["3m", "s", "fy2018", "capex"]);
  });
});
