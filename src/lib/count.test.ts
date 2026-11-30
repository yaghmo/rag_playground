import { beforeEach, describe, expect, it, vi } from "vitest";

describe("count", () => {
  beforeEach(() => vi.resetModules());
  const load = async () => (await import("./count")).count;

  it("sends a visit once, and only the first quiz result", async () => {
    const count = await load();
    const fetch = vi.fn().mockResolvedValue({});
    const live = { fetch, host: "rag-measured.vercel.app" };
    count("visit", live);
    count("visit", live);
    count("quiz-mid", live);
    count("quiz-high", live);
    expect(fetch.mock.calls.map((c) => JSON.parse(c[1].body).event)).toEqual(["visit", "quiz-mid"]);
  });

  it("sends nothing from another host", async () => {
    const count = await load();
    const fetch = vi.fn();
    count("visit", { fetch, host: "localhost" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stays silent when the request fails", async () => {
    const count = await load();
    const fetch = vi.fn().mockRejectedValue(new Error("down"));
    expect(() => count("visit", { fetch, host: "rag-measured.vercel.app" })).not.toThrow();
  });
});
