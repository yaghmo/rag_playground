import { describe, expect, it } from "vitest";
import { doctagsToMarkdown } from "./doctags";

// Heading and paragraph lines are verbatim from the example output on the
// onnx-community/granite-docling-258M-ONNX model card; the demo Space ships no
// table sample, so the 2x2 OTSL table is written from the tags its parser.js reads.
const FIXTURE = `<doctag><page_header><loc_115><loc_27><loc_385><loc_34>Energy Budget of WASP-121 b from JWST/NIRISS Phase Curve</page_header>
<title><loc_41><loc_20><loc_239><loc_30>Heading</title>
<section_header_level_1><loc_73><loc_276><loc_207><loc_283>2.5. Planetary Effective Temperature</section_header_level_1>
<text><loc_41><loc_349><loc_239><loc_364>We convert the fitted F$_{p}$ / F$_{∗}$ emission spectra to brightness temperature by wavelength,</text>
<otsl><loc_41><loc_370><loc_239><loc_400><ched>Quarter<ched>Revenue<nl><fcel>Q1<fcel>4.2<nl></otsl>
</doctag><|end_of_text|>`;

describe("doctagsToMarkdown", () => {
  const md = doctagsToMarkdown(FIXTURE);

  it("turns the title into a level-one heading and section headers one level down", () => {
    expect(md).toContain("# Heading");
    expect(md).toContain("## 2.5. Planetary Effective Temperature");
  });
  it("keeps the paragraph and drops location tokens", () => {
    expect(md).toContain("We convert the fitted F$_{p}$ / F$_{∗}$ emission spectra to brightness temperature by wavelength,");
    expect(md).not.toMatch(/<loc_\d+>/);
    expect(md).not.toContain("<|end_of_text|>");
  });
  it("drops page headers", () => {
    expect(md).not.toContain("Energy Budget of WASP-121 b");
  });
  it("writes the table as Markdown with its header row", () => {
    expect(md).toContain("| Quarter | Revenue |\n| --- | --- |\n| Q1 | 4.2 |");
  });
  it("separates blocks by blank lines, so the cutter sees them as units", () => {
    expect(md.split("\n\n")).toHaveLength(4);
  });
  it("keeps a table's caption as a line above the table", () => {
    expect(doctagsToMarkdown("<otsl><loc_1><caption><loc_2>Table 1. Sales</caption><ched>A<ched>B<nl><fcel>1<fcel>2<nl></otsl>")).toBe(
      "Table 1. Sales\n\n| A | B |\n| --- | --- |\n| 1 | 2 |",
    );
  });
  it("gives an empty string for an empty input", () => {
    expect(doctagsToMarkdown("")).toBe("");
  });
  it("writes lists and repeats a spanned cell's text", () => {
    const out = doctagsToMarkdown(
      "<unordered_list><list_item>· one</list_item><list_item>two</list_item></unordered_list>" +
        "<ordered_list><list_item>first</list_item></ordered_list>" +
        "<otsl><ched>A<lcel><nl><fcel>x|y<fcel>z<nl></otsl>",
    );
    expect(out).toBe("- one\n- two\n\n1. first\n\n| A | A |\n| --- | --- |\n| x\\|y | z |");
  });
});
