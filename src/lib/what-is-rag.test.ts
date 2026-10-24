import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { walkCode, whatIsRag } from "./what-is-rag.content";

describe("lesson 0 copy", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(whatIsRag.en, whatIsRag.fr)).toEqual([]);
  });

  it("walks the same steps in both languages, each with a title and a text", () => {
    expect(whatIsRag.fr.walk.length).toBe(whatIsRag.en.walk.length);
    expect(walkCode.length).toBe(whatIsRag.en.walk.length);
    for (const step of [...whatIsRag.en.walk, ...whatIsRag.fr.walk]) {
      expect(step.title.trim()).not.toBe("");
      expect(step.text.trim()).not.toBe("");
    }
  });

  it("has a row of the comparison for every column", () => {
    for (const c of [whatIsRag.en.compare, whatIsRag.fr.compare]) {
      for (const row of c.rows) expect(row.length).toBe(c.columns.length);
    }
  });
});
