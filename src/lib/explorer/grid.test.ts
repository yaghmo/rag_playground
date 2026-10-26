import { describe, it, expect } from "vitest";
import { DEFAULT, answers, checkGrid, compare, found, foundFor, keyOf, latest, loadQuestion, unusedSwitches } from "./grid";
import type { Grid, Setting } from "./types";

const HYBRID = "256|on|small|on|hybrid|type+rerank";
const KEYWORD = "256|on|small|on|keyword|type+rerank";
const OFF = "256|on|small|off|hybrid|type+rerank";

// 4 questions; ranks are the right page's place in the 5 passages, 0 when it was not sent
const grid: Grid = {
  source: "fixture",
  keys: [HYBRID, KEYWORD, OFF],
  questions: ["q1", "q2", "q3", "q4"],
  ranks: ["1305", "0020", "5000"],
  chunks: { "256|on|small": 36120 },
  answers: [
    { setting: { key: HYBRID, passages: 3, thinking: "off" }, run: "15 October 2026", right: "1101" },
    { setting: { key: OFF, passages: 5, thinking: "off" }, run: "15 October 2026", right: "1000" },
  ],
};

function fakeFetch(files: Record<string, unknown>): typeof fetch {
  const calls: string[] = [];
  const f = (async (url: string) => {
    calls.push(url);
    if (!(url in files)) return new Response("missing", { status: 404 });
    return new Response(JSON.stringify(files[url]), { status: 200 });
  }) as unknown as typeof fetch;
  return Object.assign(f, { calls });
}

describe("explorer settings", () => {
  it("keys the six search switches in pipeline order", () => {
    expect(keyOf(DEFAULT)).toBe(HYBRID);
    expect(keyOf({ ...DEFAULT, size: 128, name: "off", embedder: "base", search: "keyword", reorder: "none" }))
      .toBe("128|off|base|on|keyword|none");
  });

  it("starts from the course's best measured setting", () => {
    expect(DEFAULT).toEqual({ size: 256, name: "on", embedder: "small", plan: "on", search: "hybrid", reorder: "type+rerank", passages: 3, thinking: "off" });
  });
});

describe("found", () => {
  it("counts the questions whose right page is among the passages sent", () => {
    expect(found(grid, { ...DEFAULT, passages: 1 })).toBe(1);
    expect(found(grid, { ...DEFAULT, passages: 3 })).toBe(2);
    expect(found(grid, { ...DEFAULT, passages: 5 })).toBe(3);
  });

  it("gives one question's rank, 0 when the page was not sent", () => {
    expect(foundFor(grid, DEFAULT, 1)).toBe(3);
    expect(foundFor(grid, DEFAULT, 2)).toBe(0);
  });
});

describe("answers", () => {
  it("counts right answers where an answer run exists", () => {
    expect(answers(grid, DEFAULT)).toEqual({ measured: true, right: 3, run: "15 October 2026" });
  });

  it("names the nearest measured setting where none was run", () => {
    const s: Setting = { ...DEFAULT, search: "keyword", thinking: "on" };
    const a = answers(grid, s);
    expect(a.measured).toBe(false);
    if (a.measured) return;
    expect(a.nearest).toEqual(DEFAULT);
    expect(a.right).toBe(3);
  });

  it("breaks a tie by keeping the early stages, changing the late ones", () => {
    // one switch away from both runs: plan (early) or passages (late); the run with the same plan wins
    const a = answers(grid, { ...DEFAULT, plan: "off", passages: 3 });
    expect(a.measured).toBe(false);
    if (a.measured) return;
    expect(a.nearest).toEqual({ ...DEFAULT, plan: "off", passages: 5 });
  });
});

describe("unused switches", () => {
  it("says the embedder does nothing for keyword search", () => {
    expect(unusedSwitches({ ...DEFAULT, search: "keyword" })).toContain("embedder");
    expect(unusedSwitches(DEFAULT)).not.toContain("embedder");
  });

  it("says the page type rule does nothing without the plan's hints", () => {
    expect(unusedSwitches({ ...DEFAULT, plan: "off", reorder: "type" })).toContain("reorder");
    expect(unusedSwitches({ ...DEFAULT, plan: "on", reorder: "type" })).not.toContain("reorder");
  });

  it("says the page type part does nothing without the plan, also before the reranker", () => {
    expect(unusedSwitches({ ...DEFAULT, plan: "off", reorder: "type+rerank" })).toContain("reorder");
    expect(unusedSwitches({ ...DEFAULT, plan: "off", reorder: "rerank" })).not.toContain("reorder");
  });
});

describe("compare", () => {
  it("calls a change under 3 questions in 150 the same", () => {
    expect(compare(60, 62)).toBe("same");
    expect(compare(60, 63)).toBe("up");
    expect(compare(63, 60)).toBe("down");
  });
});

describe("latest", () => {
  it("drops an earlier load that finishes after a newer one", async () => {
    const wrap = latest<string>();
    let finishSlow!: (v: string) => void;
    const slow = wrap(new Promise((r) => { finishSlow = r; }));
    const fast = wrap(Promise.resolve("q2"));
    expect(await fast).toBe("q2");
    finishSlow("q1");
    expect(await slow).toBe("stale");
  });

  it("drops an earlier load that fails after a newer one", async () => {
    const wrap = latest<string>();
    let failSlow!: (e: Error) => void;
    const slow = wrap(new Promise((_, no) => { failSlow = no; }));
    expect(await wrap(Promise.resolve("q2"))).toBe("q2");
    failSlow(new Error("404"));
    expect(await slow).toBe("stale");
  });

  it("still reports the failure of the latest load", async () => {
    const wrap = latest<string>();
    await expect(wrap(Promise.reject(new Error("404")))).rejects.toThrow("404");
  });
});

describe("loading", () => {
  it("accepts a grid whose rows all have one digit per question", () => {
    expect(checkGrid(grid)).toBe(grid);
  });

  it("refuses files that do not match", () => {
    expect(() => checkGrid({ ...grid, ranks: ["130", "0020", "5000"] })).toThrow("explorer files do not match");
    expect(() => checkGrid({ ...grid, answers: [{ ...grid.answers[0], right: "11" }] })).toThrow("explorer files do not match");
  });

  it("fetches a question file once", async () => {
    const q = { id: "q1", question: "?", reference: "$1", evidence: [], passages: {}, snippets: {}, answers: [] };
    const f = fakeFetch({ "/explorer/q/q1.json": q });
    await loadQuestion("q1", f);
    await loadQuestion("q1", f);
    expect((f as unknown as { calls: string[] }).calls).toEqual(["/explorer/q/q1.json"]);
  });

  it("loads one question's file by id", async () => {
    const q = { id: "q2", question: "?", reference: "$1", evidence: ["A#3"], passages: {}, snippets: {}, answers: [] };
    const f = fakeFetch({ "/explorer/q/q2.json": q });
    expect(await loadQuestion("q2", f)).toEqual(q);
  });
});
