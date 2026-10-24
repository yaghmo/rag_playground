import { describe, it, expect } from "vitest";
import { runChunk } from "./chunk";

const body = { sizes: [{ tokens: 128, chunks: ["a", "b"] }, { tokens: 512, chunks: ["ab"] }] };
const fetchWith = (status: number, json: unknown, seen: { body?: string } = {}) =>
  (async (_u: string, init?: RequestInit) => {
    seen.body = init?.body as string;
    return new Response(JSON.stringify(json), { status });
  }) as typeof fetch;

describe("runChunk", () => {
  it("returns the chunks at both sizes", async () => {
    const seen: { body?: string } = {};
    expect(await runChunk("some text", [128, 512], { fetch: fetchWith(200, body, seen) })).toEqual({ kind: "live", data: body });
    expect(JSON.parse(seen.body!)).toEqual({ text: "some text", sizes: [128, 512] });
  });

  it("keeps the example on a refused text", async () => {
    expect(await runChunk("", [128, 512], { fetch: fetchWith(400, { error: "no" }) })).toEqual({ kind: "example", reason: "bad-input" });
  });

  it("keeps the example when the reply has no chunks", async () => {
    expect(await runChunk("x", [128, 512], { fetch: fetchWith(200, { sizes: [{ tokens: 128 }] }) })).toEqual({ kind: "example", reason: "error" });
  });
});
