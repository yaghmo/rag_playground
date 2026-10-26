import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { explorer } from "./explorer.content";

describe("lesson 9, the explorer", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(explorer.en, explorer.fr)).toEqual([]);
  });

  it("names every option of every switch in both languages", () => {
    for (const l of [explorer.en, explorer.fr]) {
      expect(Object.keys(l.options.size)).toEqual(["128", "256", "512"]);
      expect(Object.keys(l.options.reorder)).toEqual(["none", "type", "rerank", "type+rerank"]);
      expect(Object.keys(l.options.passages)).toEqual(["1", "2", "3", "5"]);
    }
  });
});
