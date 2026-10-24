import { describe, it, expect } from "vitest";
import { postDemo } from "./demo";

const isOk = (x: unknown): x is { ok: true } => (x as { ok?: unknown })?.ok === true;

function fakeFetch(status: number, body: unknown, seen: { init?: RequestInit } = {}): typeof fetch {
  return (async (_url: string, init?: RequestInit) => {
    seen.init = init;
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
}

describe("postDemo", () => {
  it("returns live data on 200 with a valid body", async () => {
    expect(await postDemo("/api/x", {}, isOk, { fetch: fakeFetch(200, { ok: true }) })).toEqual({ kind: "live", data: { ok: true } });
  });

  it.each([
    [429, "capped"], [403, "window"], [400, "bad-input"], [503, "unavailable"], [502, "error"],
  ])("maps %i to %s", async (status, reason) => {
    expect(await postDemo("/api/x", {}, isOk, { fetch: fakeFetch(status, { error: "no" }) })).toEqual({ kind: "example", reason });
  });

  it("treats a 200 with a wrong body as an error", async () => {
    expect(await postDemo("/api/x", {}, isOk, { fetch: fakeFetch(200, { nope: 1 }) })).toEqual({ kind: "example", reason: "error" });
  });

  it("treats a thrown fetch as an error", async () => {
    const boom = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    expect(await postDemo("/api/x", {}, isOk, { fetch: boom })).toEqual({ kind: "example", reason: "error" });
  });

  it("sends the visitor's own key as X-Gemini-Key, and no header when it is blank", async () => {
    const a: { init?: RequestInit } = {};
    await postDemo("/api/x", {}, isOk, { fetch: fakeFetch(200, { ok: true }, a), ownKey: " k1 " });
    expect((a.init?.headers as Record<string, string>)["X-Gemini-Key"]).toBe("k1");
    const b: { init?: RequestInit } = {};
    await postDemo("/api/x", {}, isOk, { fetch: fakeFetch(200, { ok: true }, b), ownKey: "  " });
    expect(b.init?.headers as Record<string, string>).not.toHaveProperty("X-Gemini-Key");
  });
});
