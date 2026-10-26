import { describe, expect, it } from "vitest";
import { Bm25 } from "./bm25";
import { fitPassages, MSG_CLIENT, parseCitations, retrieve, Runner, stateOf } from "./notebook";
import type { Library, Settings } from "./types";

const texts = ["apple pie", "banana split", "cherry tart", "apple tart"];
const lib: Library = {
  size: 256,
  docs: [{ name: "d", title: "D", kind: "report" }],
  chunks: texts.map((text, i) => ({ doc: 0, page: i, text, tokens: 2 })),
  vectors: new Float32Array(4 * 384),
};
const settings: Settings = { size: 256, mode: "keyword", plan: true, passages: 3 };
const vec = new Float32Array(384);

describe("parseCitations", () => {
  it("links [n] within the passages sent and leaves other brackets as text", () => {
    expect(parseCitations("A [2] and [7].", 3)).toEqual([
      { text: "A " }, { text: "[2]", cite: 2 }, { text: " and [7]." },
    ]);
  });
  it("treats [0] as text and a bare answer as one piece", () => {
    expect(parseCitations("x [0]", 3)).toEqual([{ text: "x [0]" }]);
    expect(parseCitations("", 3)).toEqual([]);
  });
});

describe("stateOf", () => {
  it("maps statuses to page states", () => {
    expect(stateOf(200)).toBe("ok");
    expect(stateOf(429, MSG_CLIENT)).toBe("client");
    expect(stateOf(429, "Today's free runs are used up.")).toBe("capped");
    expect(stateOf(429)).toBe("capped");
    expect(stateOf(403)).toBe("window");
    expect(stateOf(502)).toBe("failed");
    expect(stateOf(503)).toBe("unavailable");
    expect(stateOf(400)).toBe("tooLong");
    expect(stateOf(0)).toBe("offline");
  });
});

describe("fitPassages", () => {
  const bytes = (question: string, passages: { text: string; page: number | null }[]) =>
    new TextEncoder().encode(JSON.stringify({ question, passages })).length;

  it("leaves passages that fit as they are", () => {
    const ps = [{ text: "short", page: 4 }, { text: "also short", page: 12 }];
    expect(fitPassages(ps, "q?", 16_000)).toEqual(ps);
  });

  it("caps each passage at 4,000 characters", () => {
    expect(fitPassages([{ text: "a".repeat(5000), page: 1 }], "q", 16_000)[0].text).toHaveLength(4000);
  });

  it("cuts the longest first until the body fits, keeping every passage", () => {
    const ps = [{ text: "é".repeat(4000), page: 1 }, { text: "€".repeat(4000), page: 2 }, { text: "x".repeat(100), page: 3 }];
    const out = fitPassages(ps, "Which segment grew most?", 16_000);
    expect(bytes("Which segment grew most?", out)).toBeLessThanOrEqual(16_000);
    expect(out).toHaveLength(3);
    expect(out.map((p) => p.page)).toEqual([1, 2, 3]);
    expect(out[2].text).toBe("x".repeat(100)); // the short one is untouched
    for (const p of out) expect(p.text.length).toBeGreaterThan(0);
  });
});

describe("retrieve", () => {
  const bm25 = new Bm25(texts);
  it("merges planned queries round-robin, keeps the first N, ranks by first finder", () => {
    const out = retrieve(lib, bm25, [{ text: "apple", vector: vec }, { text: "cherry", vector: vec }], settings);
    expect(out).toEqual([{ chunk: 0, rank: 1 }, { chunk: 2, rank: 1 }, { chunk: 3, rank: 2 }]);
  });
  it("cuts to settings.passages", () => {
    const out = retrieve(lib, bm25, [{ text: "apple", vector: vec }], { ...settings, passages: 1 });
    expect(out).toEqual([{ chunk: 0, rank: 1 }]);
  });
});

describe("Runner", () => {
  it("resolves a superseded run undefined and aborts its signal", async () => {
    const r = new Runner();
    let first!: AbortSignal;
    const a = r.run(async (s) => { first = s; await new Promise((ok) => setTimeout(ok, 10)); return "old"; });
    const b = r.run(async () => "new");
    expect(await a).toBeUndefined();
    expect(await b).toBe("new");
    expect(first.aborted).toBe(true);
  });
  it("swallows errors of a superseded run but not of the current one", async () => {
    const r = new Runner();
    const a = r.run(async () => { await new Promise((ok) => setTimeout(ok, 5)); throw new Error("x"); });
    const b = r.run(async () => "ok");
    expect(await a).toBeUndefined();
    expect(await b).toBe("ok");
    await expect(r.run(async () => { throw new Error("boom"); })).rejects.toThrow("boom");
  });
  it("a switch change re-runs the last question; only that answer lands", async () => {
    const r = new Runner();
    const landed: string[] = [];
    let last = "";
    const ask = async (q: string, mode: string) => {
      last = q;
      const v = await r.run(async () => { await new Promise((ok) => setTimeout(ok, 5)); return `${q}/${mode}`; });
      if (v !== undefined) landed.push(v);
    };
    const first = ask("why?", "keyword");
    const rerun = ask(last, "hybrid"); // switch changed mid-flight: re-ask the last question
    await Promise.all([first, rerun]);
    expect(landed).toEqual(["why?/hybrid"]);
  });
});
