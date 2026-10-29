import { describe, expect, it } from "vitest";
import { boxes, locate } from "./locate";

const items = (...strs: string[]) => strs.map((str) => ({ str }));
const LONG = "Revenue grew by twelve percent in the year driven by data centre sales";

describe("locate", () => {
  const page = items("Annual report", "Revenue grew by twelve percent", " in the year driven by", " data centre sales", "Costs fell.");
  it("finds the items that hold the passage", () => {
    expect(locate(page, LONG)).toEqual([1, 3]);
  });
  it("ignores whitespace and line breaks", () => {
    expect(locate(page, "Revenue grew by\ntwelve percent  in the year\n driven by data centre sales")).toEqual([1, 3]);
  });
  it("matches a passage shorter than 40 characters whole", () => {
    expect(locate(page, "Costs fell.")).toEqual([4, 4]);
  });
  it("returns null when the start is not on the page", () => {
    expect(locate(page, "Nothing like this appears anywhere in the text above at all")).toBeNull();
  });
  it("returns null for an empty page or an empty passage", () => {
    expect(locate([], LONG)).toBeNull();
    expect(locate(page, "  ")).toBeNull();
  });
  it("marks the start when the passage's end was altered by the cutter", () => {
    expect(locate(page, `${LONG} and then some text the chunker added that is not on the page`)).toEqual([1, 2]);
  });
});

describe("boxes", () => {
  const item = { str: "x", transform: [10, 0, 0, 10, 100, 700], width: 50, height: 10 };
  it("places a text item from the top left", () => {
    expect(boxes([item], [0, 0], { scale: 1, height: 800 })).toEqual([{ x: 100, y: 90, w: 50, h: 10 }]);
  });
  it("scales with the page", () => {
    expect(boxes([item], [0, 0], { scale: 2, height: 1600 })).toEqual([{ x: 200, y: 180, w: 100, h: 20 }]);
  });
  it("skips an item with no position", () => {
    expect(boxes([{ str: "y" }, item], [0, 1], { scale: 1, height: 800 })).toHaveLength(1);
  });
});
