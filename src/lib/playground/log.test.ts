import { describe, expect, it } from "vitest";
import { pushLog, type LogLine } from "./log";

describe("pushLog", () => {
  it("appends a line with a new key", () => {
    expect(pushLog([], "read", "a")).toEqual([{ key: "read", text: "a" }]);
  });
  it("updates the last line in place when the key repeats", () => {
    let lines: LogLine[] = [];
    for (const n of [1, 2, 3]) lines = pushLog(lines, "embed", `n ${n}`);
    expect(lines).toEqual([{ key: "embed", text: "n 3" }]);
  });
  it("appends when another key came in between", () => {
    const lines = pushLog(pushLog(pushLog([], "embed", "1"), "cut", "c"), "embed", "2");
    expect(lines.map((l) => l.text)).toEqual(["1", "c", "2"]);
  });
  it("keeps the newest 30 lines", () => {
    let lines: LogLine[] = [];
    for (let i = 0; i < 40; i++) lines = pushLog(lines, `k${i}`, String(i));
    expect(lines).toHaveLength(30);
    expect(lines[29].text).toBe("39");
    expect(lines[0].text).toBe("10");
  });
  it("does not change its input", () => {
    const input = Object.freeze([Object.freeze({ key: "a", text: "x" })]);
    expect(() => pushLog(input as LogLine[], "a", "y")).not.toThrow();
    expect(input[0].text).toBe("x");
  });
});
