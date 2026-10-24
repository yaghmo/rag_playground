import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { measure } from "./measure.content";
import saved from "./measure.saved.json";

const VERDICTS = ["right", "wrong"];

describe("lesson 8", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(measure.en, measure.fr)).toEqual([]);
  });

  it("keeps a reference, an answer and every judge's verdict for each saved case", () => {
    expect(saved.cases).toHaveLength(5);
    for (const c of saved.cases) {
      expect(c.reference.trim()).not.toBe("");
      expect(c.answer.trim()).not.toBe("");
      for (const v of [c.judge, c.judgeTolerance, c.code]) expect(VERDICTS).toContain(v);
    }
  });

  it("shows what the lesson says: the first judge failed all five, the code passed all five", () => {
    expect(saved.cases.every((c) => c.judge === "wrong" && c.code === "right")).toBe(true);
  });

  it("names every saved case in both languages", () => {
    for (const l of [measure.en, measure.fr]) expect(Object.keys(l.cases).sort()).toEqual(saved.cases.map((c) => c.id).sort());
  });

  it("compares the judges, a cell per column", () => {
    for (const c of [measure.en.compare, measure.fr.compare]) for (const row of c.rows) expect(row.length).toBe(c.columns.length);
    for (const l of [measure.en, measure.fr]) expect(l.demoColumns).toHaveLength(6);
  });
});
