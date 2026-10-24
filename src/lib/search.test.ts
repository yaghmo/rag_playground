import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { search, MODES } from "./search.content";
import saved from "./search.saved.json";

describe("lesson 4", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(search.en, search.fr)).toEqual([]);
  });

  it("names every mode the saved results use, in both languages", () => {
    for (const q of saved.questions) expect(Object.keys(q.modes).sort()).toEqual([...MODES].sort());
    for (const l of [search.en, search.fr]) expect(Object.keys(l.modeNames).sort()).toEqual([...MODES].sort());
  });

  it("marks the right page consistently: a rank of 1 to 3 means it is in the top 3 shown", () => {
    for (const q of saved.questions) {
      for (const m of Object.values(q.modes)) {
        expect(m.top).toHaveLength(3);
        const inTop = m.top.some((p) => q.evidence.includes(p));
        expect(inTop).toBe(m.rank !== null && m.rank <= 3);
      }
    }
  });

  it("compares the four searches, a cell per column", () => {
    for (const c of [search.en.compare, search.fr.compare]) for (const row of c.rows) expect(row.length).toBe(c.columns.length);
  });
});
