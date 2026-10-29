import { describe, expect, it } from "vitest";
import { GRANITE_MAX_PAGES, graniteAllowed, isOn } from "./flags";

describe("isOn", () => {
  it("is off only for the value off, in any case", () => {
    expect(isOn("off")).toBe(false);
    expect(isOn("OFF")).toBe(false);
  });
  it("is on when unset, empty or anything else", () => {
    expect(isOn(undefined)).toBe(true);
    expect(isOn("")).toBe(true);
    expect(isOn("on")).toBe(true);
  });
});

describe("graniteAllowed", () => {
  it("takes documents up to the cap and no more", () => {
    expect(graniteAllowed(GRANITE_MAX_PAGES)).toBe(true);
    expect(graniteAllowed(GRANITE_MAX_PAGES + 1)).toBe(false);
  });
});
