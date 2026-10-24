import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { query } from "./query.content";
import example from "./rewrite-example.json";

describe("lesson 5", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(query.en, query.fr)).toEqual([]);
  });

  it("compares the options, a cell per column", () => {
    for (const c of [query.en.compare, query.fr.compare]) for (const row of c.rows) expect(row.length).toBe(c.columns.length);
  });

  it("ships a saved rewrite with a conversation, a follow-up and the planner's search", () => {
    expect(example.history.length).toBeGreaterThan(0);
    expect(example.history.every((t) => (t.role === "user" || t.role === "assistant") && t.content.trim() !== "")).toBe(true);
    expect(example.followUp.trim()).not.toBe("");
    expect(example.searches[0].query.trim()).not.toBe("");
  });

  it("scores every version the page shows", () => {
    for (const l of [query.en, query.fr]) expect(Object.keys(l.versions).sort()).toEqual(Object.keys(example.scores).sort());
  });
});
