import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { chunks } from "./chunks.content";
import example from "./chunks-example.json";

describe("lesson 2", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(chunks.en, chunks.fr)).toEqual([]);
  });

  it("compares the three sizes, a cell per column", () => {
    for (const c of [chunks.en.compare, chunks.fr.compare]) {
      expect(c.rows.map((r) => r[0])).toEqual(["128", "256", "512"]);
      for (const row of c.rows) expect(row.length).toBe(c.columns.length);
    }
  });

  it("ships a saved example cut at 128 and 512, the smaller size in more passages", () => {
    expect(example.text.trim()).not.toBe("");
    expect(example.sizes.map((s) => s.tokens)).toEqual([128, 512]);
    expect(example.sizes[0].chunks.length).toBeGreaterThan(example.sizes[1].chunks.length);
    expect(example.sizes.every((s) => s.chunks.every((c) => c.trim() !== ""))).toBe(true);
  });
});
