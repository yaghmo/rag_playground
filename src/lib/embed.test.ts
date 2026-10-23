import { describe, it, expect } from "vitest";
import { runEmbed, formatBytes, shown, type EmbedResponse } from "./embed";

const ok: EmbedResponse = {
  model: "gemini-embedding-2",
  sizes: [
    { dims: 768, bytes: 3072, head: [0.1, 0, 0, 0, 0, 0, 0, 0] },
    { dims: 3072, bytes: 12288, head: [0.05, 0, 0, 0, 0, 0, 0, 0] },
  ],
  source: "site",
};

function fakeFetch(status: number, body: unknown, seen: RequestInit[] = []): typeof fetch {
  return (async (_url: string, init: RequestInit) => {
    seen.push(init);
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
}

describe("runEmbed", () => {
  it("live on 200", async () => {
    const r = await runEmbed("Sales went up", { fetch: fakeFetch(200, ok) });
    expect(r).toEqual({ kind: "live", data: ok });
  });

  it("falls back on 429", async () => {
    const r = await runEmbed("a", { fetch: fakeFetch(429, { error: "Try again tomorrow, or use your own key." }) });
    expect(r).toEqual({ kind: "example", reason: "capped" });
  });

  it("falls back on 403", async () => {
    const r = await runEmbed("a", { fetch: fakeFetch(403, { error: "Use your own key." }) });
    expect(r.kind === "example" && r.reason).toBe("window");
  });

  it("falls back on 400", async () => {
    const r = await runEmbed("", { fetch: fakeFetch(400, { error: "Type some text to embed." }) });
    expect(r).toEqual({ kind: "example", reason: "bad-input" });
  });

  it("falls back on 503 as unavailable", async () => {
    const r = await runEmbed("a", { fetch: fakeFetch(503, { error: "not available" }) });
    expect(r).toEqual({ kind: "example", reason: "unavailable" });
  });

  it("never passes the server's English text through", async () => {
    const r = await runEmbed("a", { fetch: fakeFetch(429, { error: "English only" }) });
    expect(JSON.stringify(r)).not.toContain("English only");
  });

  it("falls back on network error", async () => {
    const failing = (async () => { throw new TypeError("network down"); }) as unknown as typeof fetch;
    const r = await runEmbed("a", { fetch: failing });
    expect(r.kind === "example" && r.reason).toBe("error");
  });

  it("falls back on a 200 that is not the expected shape", async () => {
    const r = await runEmbed("a", { fetch: fakeFetch(200, { nope: true }) });
    expect(r.kind === "example" && r.reason).toBe("error");
  });

  it("sends X-Gemini-Key only when ownKey is set", async () => {
    const seen: RequestInit[] = [];
    await runEmbed("a", { fetch: fakeFetch(200, ok, seen) });
    await runEmbed("a", { fetch: fakeFetch(200, ok, seen), ownKey: "  my-key " });
    const headers = seen.map((s) => new Headers(s.headers));
    expect(headers[0].has("X-Gemini-Key")).toBe(false);
    expect(headers[1].get("X-Gemini-Key")).toBe("my-key");
  });
});

describe("formatBytes", () => {
  it("rounds to KB", () => {
    expect(formatBytes(3072)).toBe("3 KB");
    expect(formatBytes(12288)).toBe("12 KB");
    expect(formatBytes(512)).toBe("512 bytes");
  });
  it("uses French units in French", () => {
    expect(formatBytes(3072, "fr")).toBe("3 Ko");
    expect(formatBytes(512, "fr")).toBe("512 octets");
  });
});

import { barStyle } from "./embed";
describe("barStyle", () => {
  it("draws a positive value right of the centre", () => expect(barStyle(0.0625)).toBe("--l:50%;--w:25%"));
  it("draws a negative value left of the centre", () => expect(barStyle(-0.0625)).toBe("--l:25%;--w:25%"));
  it("caps the bar at half the track", () => expect(barStyle(5)).toBe("--l:50%;--w:50%"));
});

describe("shown", () => {
  const example = { ...ok, source: "site" as const };
  const other: EmbedResponse = { ...ok, sizes: ok.sizes.map((s) => ({ ...s, head: s.head.map(() => 0.9) })) };
  it("shows live data on success", () => expect(shown({ kind: "live", data: other }, example)).toBe(other));
  it("goes back to the saved example on any fallback", () =>
    expect(shown({ kind: "example", reason: "error" }, example)).toBe(example));
});
