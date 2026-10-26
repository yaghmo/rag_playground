import { describe, expect, it } from "vitest";
import { normalize, prepareQuery, QUERY_PREFIX } from "./embedder";

describe("embedder pure parts", () => {
  it("prefixes queries", () => {
    expect(prepareQuery("cash")).toBe(QUERY_PREFIX + "cash");
    expect(prepareQuery("cash").startsWith("Represent this sentence for searching relevant passages: ")).toBe(true);
  });
  it("normalizes to unit length", () => {
    const v = normalize(new Float32Array([3, 4]));
    expect(v[0]).toBeCloseTo(0.6);
    expect(v[1]).toBeCloseTo(0.8);
  });
  it("leaves a zero vector alone", () => {
    expect(Array.from(normalize(new Float32Array(3)))).toEqual([0, 0, 0]);
  });
});
