import { describe, expect, it } from "vitest";
import { isDesktopish, joinPages, MAX_PAGES, PAGE_BREAK } from "./read";

describe("joinPages", () => {
  it("puts exactly one page break between two pages", () => {
    const joined = joinPages(["a", "b"]);
    expect(joined.split(PAGE_BREAK).length - 1).toBe(1);
    expect(joined).toBe("a\n\n<!-- page-break -->\n\nb");
  });
  it("leaves a single page alone", () => {
    expect(joinPages(["only"])).toBe("only");
  });
  it("caps a PDF at a hundred pages", () => {
    expect(MAX_PAGES).toBe(100);
  });
});

describe("isDesktopish", () => {
  it("keeps Granite to computers with a fine pointer", () => {
    expect(isDesktopish({ coarsePointer: false, mobile: false })).toBe(true);
  });
  it("refuses phones and tablets, whichever signal gives them away", () => {
    expect(isDesktopish({ coarsePointer: true, mobile: false })).toBe(false);
    expect(isDesktopish({ coarsePointer: false, mobile: true })).toBe(false);
  });
});
