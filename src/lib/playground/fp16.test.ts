import { describe, expect, it } from "vitest";
import { decodeF16, decodeF16Base64, encodeF16Base64 } from "./fp16";

describe("fp16", () => {
  it("decodes half-float bytes exactly", () => {
    // 1, -2, 0.5, 0 as little-endian binary16
    const bytes = new Uint8Array([0x00, 0x3c, 0x00, 0xc0, 0x00, 0x38, 0x00, 0x00]);
    expect(Array.from(decodeF16(bytes.buffer))).toEqual([1, -2, 0.5, 0]);
  });

  it("round-trips 384 values through base64 within 1e-3", () => {
    const v = Float32Array.from({ length: 384 }, () => Math.random() * 0.6 - 0.3);
    const back = decodeF16Base64(encodeF16Base64(v));
    expect(back.length).toBe(384);
    v.forEach((x, i) => expect(Math.abs(back[i] - x)).toBeLessThan(1e-3));
  });
});
