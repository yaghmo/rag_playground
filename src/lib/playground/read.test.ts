import { describe, expect, it } from "vitest";
import { joinPages, MAX_PAGES, PAGE_BREAK } from "./read";

describe("joinPages", () => {
  it("puts exactly one page break between two pages", () => {
    const joined = joinPages(["a", "b"]);
    expect(joined.split(PAGE_BREAK).length - 1).toBe(1);
    expect(joined).toBe("a\n\n<!-- page-break -->\n\nb");
  });
  it("leaves a single page alone", () => {
    expect(joinPages(["only"])).toBe("only");
  });
  it("caps a PDF at five pages", () => {
    expect(MAX_PAGES).toBe(5);
  });
});
