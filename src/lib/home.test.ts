import { describe, it, expect } from "vitest";
import { home, pages } from "./home.content";
import { lessons } from "./registry";

describe("home content", () => {
  it("en and fr show the same measured run", () => {
    const pick = (l: "en" | "fr") => home[l].rows.map((r) => [r.score, r.right, r.lesson, r.page]);
    expect(pick("fr")).toEqual(pick("en"));
  });

  it("every row points at a real lesson and a saved page", () => {
    const slugs = new Set(lessons.map((l) => l.slug));
    for (const r of home.en.rows) {
      expect(slugs.has(r.lesson)).toBe(true);
      expect(pages[r.page]).toBeDefined();
      expect(r.score).toBeGreaterThan(0);
      expect(r.score).toBeLessThanOrEqual(150);
    }
  });

  it("every lesson has its one-line description in both languages", () => {
    for (const l of lessons) {
      expect(home.en.lines[l.slug]).toBeTruthy();
      expect(home.fr.lines[l.slug]).toBeTruthy();
    }
  });
});
