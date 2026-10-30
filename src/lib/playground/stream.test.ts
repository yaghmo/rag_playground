import { describe, expect, it } from "vitest";
import { readAnswerStream } from "./stream";

/** A body that delivers `parts` one after the other, however the lines fall across them. */
const body = (...parts: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) { for (const p of parts) c.enqueue(new TextEncoder().encode(p)); c.close(); },
  });

describe("readAnswerStream", () => {
  it("reports the answer so far after each piece, then the finished answer", async () => {
    const seen: string[] = [];
    const out = await readAnswerStream(
      body('{"t":"It was "}\n{"t":"$5,363 mil', 'lion [1]."}\n{"done":true,"model":"m"}\n'), (t) => seen.push(t));
    expect(seen).toEqual(["It was ", "It was $5,363 million [1]."]);
    expect(out).toEqual({ status: 200, answer: { text: "It was $5,363 million [1].", model: "m" } });
  });
  it("turns an error line into a 502 with its message", async () => {
    expect(await readAnswerStream(body('{"t":"It"}\n{"error":"Gemini did not answer."}\n'), () => {}))
      .toEqual({ status: 502, error: "Gemini did not answer." });
  });
  it("treats a stream cut before its last line, or a blank answer, as failed", async () => {
    expect(await readAnswerStream(body('{"t":"It was"}\n'), () => {})).toEqual({ status: 502 });
    expect(await readAnswerStream(body('{"done":true,"model":"m"}\n'), () => {})).toEqual({ status: 502 });
  });
});
