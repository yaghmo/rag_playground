import { describe, it, expect } from "vitest";
import { reportPage } from "./reports";

describe("reportPage", () => {
  it.each([
    ["COSTCO_2021_10K#38", "Costco 2021 annual report, page 38", "Costco, rapport annuel 2021, page 38"],
    ["PEPSICO_2023Q1_EARNINGS#1", "PepsiCo 2023 Q1 earnings release, page 1", "PepsiCo, résultats du T1 2023, page 1"],
    ["AMCOR_2023Q2_10Q#15", "Amcor 2023 Q2 quarterly report, page 15", "Amcor, rapport trimestriel du T2 2023, page 15"],
    ["PEPSICO_2023_8K_dated-2023-05-30#26", "PepsiCo filing of 2023-05-30, page 26", "PepsiCo, dépôt du 2023-05-30, page 26"],
    ["BLOCK_2016_10K#86", "Block 2016 annual report, page 86", "Block, rapport annuel 2016, page 86"],
    ["3M_2018_10K#58", "3M 2018 annual report, page 58", "3M, rapport annuel 2018, page 58"],
  ])("names %s", (id, en, fr) => {
    expect(reportPage(id, "en")).toBe(en);
    expect(reportPage(id, "fr")).toBe(fr);
  });

  it("falls back to the raw name for a shape it does not know", () => {
    expect(reportPage("SOMETHING_ODD#3", "en")).toBe("SOMETHING_ODD, page 3");
  });
});
