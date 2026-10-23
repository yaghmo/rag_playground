import { describe, it, expect } from "vitest";
import { t } from "./t";

describe("t", () => {
  it("returns the fr string", () => expect(t("fr", "nav.next")).toBe("Suivant"));
  it("returns the en string", () => expect(t("en", "nav.next")).toBe("Next"));
  it("throws on missing fr key", () => expect(() => t("fr", "no.such.key")).toThrow(/fr.*no\.such\.key/));
  it("every en key has a fr key", async () => {
    const { strings } = await import("./strings");
    expect(Object.keys(strings.fr).sort()).toEqual(Object.keys(strings.en).sort());
  });
});

import { hasLocale } from "./t";
describe("hasLocale", () => {
  it("accepts en and fr", () => expect(hasLocale("en") && hasLocale("fr")).toBe(true));
  it("rejects anything else", () => expect(hasLocale("de") || hasLocale("")).toBe(false));
});
