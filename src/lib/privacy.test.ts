import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { privacy } from "./privacy.content";

describe("privacy page", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(privacy.en, privacy.fr)).toEqual([]);
  });

  for (const lang of ["en", "fr"] as const) {
    const all = JSON.stringify(privacy[lang]);
    it(`${lang}: gives the contact, the 31 days, and names Vercel and Google`, () => {
      expect(all).toContain("yaghmo.belmir@gmail.com");
      expect(all).toContain("31");
      expect(all).toContain("Vercel");
      expect(all).toContain("Google");
    });
    it(`${lang}: says there is no cookie, and never speaks of one otherwise`, () => {
      expect(all).toMatch(/no cookie|aucun cookie/i);
      const text = Object.values(privacy[lang]).flatMap((v) => (typeof v === "string" ? [v] : v.text)).join("\n");
      for (const sentence of text.split(/(?<=[.!?])\s+/)) {
        if (/cookie/i.test(sentence)) expect(sentence).toMatch(/no cookie|aucun cookie/i);
      }
    });
  }

  it("says that daily totals are kept", () => {
    expect(privacy.en.logged.text.join(" ")).toContain("daily totals");
    expect(privacy.fr.logged.text.join(" ")).toContain("totaux par jour");
  });

  it("does not claim the address cannot be recovered", () => {
    for (const lang of ["en", "fr"] as const) expect(JSON.stringify(privacy[lang])).not.toMatch(/turned back|retransformer/);
  });

  it("fr: no plain space before : ; ? or !", () => {
    const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Object.values(v as object).flatMap(strings));
    for (const s of strings(privacy.fr)) expect(s).not.toMatch(/ [:;?!]/);
  });

  it("counters: Pacific midnight plus one hour is about 10 in Paris", () => {
    expect(privacy.en.howLong.text.join(" ")).toContain("10 a.m.");
    expect(privacy.fr.howLong.text.join(" ")).toContain("10 h");
  });
});
