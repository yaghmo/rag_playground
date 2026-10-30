import { describe, expect, it } from "vitest";
import { answerFacts, answerHighlight, segments } from "./span";

const passage = [
  "3M Company and Subsidiaries Consolidated Statement of Income Years ended December 31 2018",
  "Net income including noncontrolling interest $ 5,363 $ 4,869",
  "Less: Net income attributable to noncontrolling interest 14 11",
  "Net income attributable to 3M $ 5,349 $ 4,858",
].join("\n");
const answer = "In 2018, 3M's net income including noncontrolling interest was $5,363 million, and the net income attributable to 3M was $5,349 million [1].";
const runs = () => segments(passage, answerHighlight(passage, answer, 1));
const shown = (kind: string) => runs().filter((s) => s.kind === kind).map((s) => s.text);

describe("answerHighlight", () => {
  it("marks the figures the answer quotes, wherever they sit in the passage", () => {
    expect(shown("fact")).toEqual(["$ 5,363", "$ 5,349"]);
  });
  it("never marks the 3 of 3M or a year, and ignores the title line", () => {
    expect(runs().map((s) => s.text).join("")).toBe(passage);
    expect(shown("fact").join(" ")).not.toMatch(/\b(3|2018)\b/);
    expect(shown("word")).not.toContain("Statement");
  });
  it("marks the answer's words, but only on the lines that hold a figure it quotes", () => {
    expect(shown("word").filter((w) => w === "noncontrolling")).toHaveLength(1); // the row without a quoted figure stays unmarked
  });
  it("reads only the sentences that cite this passage", () => {
    expect(answerHighlight(passage, answer, 2)).toBeNull();
  });
  it("falls back to the best line by shared words when the answer quotes no figure", () => {
    const text = "Alpha beta.\nThe company sells widgets worldwide.";
    const h = answerHighlight(text, "It sells widgets worldwide [1].", 1)!;
    expect(h.facts).toEqual([]);
    expect(segments(text, h).filter((s) => s.kind === "word").map((s) => s.text)).toEqual(["sells", "widgets", "worldwide"]);
  });
  it("says nothing when nothing matches", () => {
    expect(answerHighlight(passage, "Dividends grew [1].", 1)).toBeNull();
  });
});

describe("answerFacts", () => {
  it("picks the figures an answer states with their unit, and no year or 3M", () => {
    const parts = segments(answer, answerFacts(answer)).filter((s) => s.kind === "fact").map((s) => s.text);
    expect(parts).toEqual(["$5,363 million", "$5,349 million"]);
  });
});
