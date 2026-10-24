import { describe, it, expect } from "vitest";
import { runRewrite, type Turn } from "./rewrite";

const history: Turn[] = [{ role: "user", content: "3M current assets in 2018?" }, { role: "assistant", content: "$13,709 million." }];
const good = { model: "gemini-3.5-flash-lite", searches: [{ query: "3M total current assets 2017", hints: "Balance sheet" }], source: "site" };
const fetchWith = (status: number, json: unknown, seen: { init?: RequestInit } = {}) =>
  (async (_u: string, init?: RequestInit) => { seen.init = init; return new Response(JSON.stringify(json), { status }); }) as typeof fetch;

describe("runRewrite", () => {
  it("sends the conversation and the follow-up, and returns the searches", async () => {
    const seen: { init?: RequestInit } = {};
    expect(await runRewrite(history, "and 2017?", { fetch: fetchWith(200, good, seen) })).toEqual({ kind: "live", data: good });
    expect(JSON.parse(seen.init!.body as string)).toEqual({ history, followUp: "and 2017?" });
  });

  it("keeps the example when the quota is spent", async () => {
    expect(await runRewrite(history, "and 2017?", { fetch: fetchWith(429, { error: "x" }) })).toEqual({ kind: "example", reason: "capped" });
  });

  it("keeps the example when a search has no query", async () => {
    expect(await runRewrite(history, "and 2017?", { fetch: fetchWith(200, { ...good, searches: [{ hints: "x" }] }) })).toEqual({ kind: "example", reason: "error" });
  });
});
