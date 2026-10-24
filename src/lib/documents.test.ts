import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { documents } from "./documents.content";
import saved from "./documents.saved.json";

describe("lesson 1", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(documents.en, documents.fr)).toEqual([]);
  });

  it("has the three readers' texts and where they came from", () => {
    expect(Object.keys(saved).sort()).toEqual(["docling", "markitdown", "pypdfium2", "source"]);
    for (const k of ["pypdfium2", "markitdown", "docling", "source"] as const) expect(saved[k].trim()).not.toBe("");
  });

  it("compares the same readers in both languages, a cell per column", () => {
    for (const c of [documents.en.compare, documents.fr.compare]) {
      expect(c.rows.map((r) => r[0])).toEqual(["pypdfium2", "markitdown", "Docling"]);
      for (const row of c.rows) expect(row.length).toBe(c.columns.length);
    }
  });
});
