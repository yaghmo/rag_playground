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

  // the grid shows keyword counts moving by up to 2 between the two indexes, so the note must not promise none
  it("does not say the embedder changes nothing for keyword search", () => {
    expect(explorer.en.unused.embedder).not.toMatch(/changes nothing/);
    expect(explorer.fr.unused.embedder).not.toMatch(/ne change rien/);
  });
});
