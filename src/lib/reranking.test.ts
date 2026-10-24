import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { reranking } from "./reranking.content";
import { answer } from "./answer.content";
import rerankSaved from "./reranking.saved.json";
import answerSaved from "./answer.saved.json";

describe("lessons 6 and 7", () => {
  it("pass the copy check", () => {
    expect(checkLessonCopy(reranking.en, reranking.fr)).toEqual([]);
    expect(checkLessonCopy(answer.en, answer.fr)).toEqual([]);
  });

  it("name every saved setting in both languages", () => {
    for (const l of [reranking.en, reranking.fr]) expect(Object.keys(l.settings).sort()).toEqual(rerankSaved.items.map((i) => i.key).sort());
    for (const l of [answer.en, answer.fr]) expect(Object.keys(l.settings).sort()).toEqual(answerSaved.items.map((i) => i.key).sort());
  });

  it("keep a verdict and an answer for every saved setting", () => {
    for (const s of [rerankSaved, answerSaved]) {
      expect(s.reference.trim()).not.toBe("");
      for (const i of s.items) {
        expect(typeof i.correct).toBe("boolean");
        expect(i.answer.trim()).not.toBe("");
      }
    }
  });

  it("compare the options, a cell per column", () => {
    for (const c of [reranking.en.compare, reranking.fr.compare, answer.en.compare, answer.fr.compare]) {
      for (const row of c.rows) expect(row.length).toBe(c.columns.length);
    }
  });
});
