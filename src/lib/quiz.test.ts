import { describe, it, expect } from "vitest";
import { tier } from "./quiz";
import { quiz } from "./quiz.content";
import { checkLessonCopy } from "./copy";
import { lessons } from "./registry";

describe("quiz tiers", () => {
  it("splits nine questions at under 20% and over 70%", () => {
    expect([0, 1, 2, 6, 7, 9].map((n) => tier(n, 9))).toEqual(["low", "low", "mid", "mid", "high", "high"]);
  });
  it("keeps exactly 20% and 70% in the middle", () => {
    expect(tier(2, 10)).toBe("mid");
    expect(tier(7, 10)).toBe("mid");
  });
});

describe("quiz content", () => {
  it("has the same shape in en and fr, with no English left in fr", () => {
    const strip = (c: typeof quiz.en) => JSON.parse(JSON.stringify(c));
    expect(checkLessonCopy(strip(quiz.en), strip(quiz.fr))).toEqual([]);
  });
  it("points every question at a real lesson, with four options and a valid answer", () => {
    const slugs = new Set(lessons.map((l) => l.slug));
    for (const l of ["en", "fr"] as const) {
      expect(quiz[l].questions.length).toBe(quiz.en.questions.length);
      quiz[l].questions.forEach((q, i) => {
        expect(slugs.has(q.lesson)).toBe(true);
        expect(q.options).toHaveLength(4);
        expect(q.answer).toBe(quiz.en.questions[i].answer);
        expect(q.options[q.answer]).toBeTruthy();
      });
    }
  });
});
