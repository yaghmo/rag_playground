/** Half float bits to a number. */
function fromHalf(h: number): number {
  const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
  if (e === 0) return s * f * 2 ** -24;
  if (e === 31) return f ? NaN : s * Infinity;
  return s * (1 + f / 1024) * 2 ** (e - 15);
}

/** A number to half float bits, rounded to nearest. */
function toHalf(x: number): number {
  const s = x < 0 || Object.is(x, -0) ? 0x8000 : 0;
  const a = Math.abs(x);
  if (Number.isNaN(a)) return 0x7e00;
  if (a >= 65520) return s | 0x7c00;
  if (a < 2 ** -14) return s | Math.round(a * 2 ** 24); // subnormal; rounding up to 0x400 is the smallest normal
  const e = Math.floor(Math.log2(a));
  let m = Math.round((a / 2 ** e - 1) * 1024), exp = e + 15;
  if (m === 1024) { m = 0; exp++; }
  return s | (exp << 10) | m;
}

/** Little-endian binary16 bytes to float32. */
export function decodeF16(bytes: ArrayBuffer): Float32Array {
  const v = new DataView(bytes);
  const out = new Float32Array(bytes.byteLength >> 1);
  for (let i = 0; i < out.length; i++) out[i] = fromHalf(v.getUint16(i * 2, true));
  return out;
}

export function encodeF16Base64(v: Float32Array): string {
  const view = new DataView(new ArrayBuffer(v.length * 2));
  v.forEach((x, i) => view.setUint16(i * 2, toHalf(x), true));
  let bin = "";
  new Uint8Array(view.buffer).forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

export function decodeF16Base64(s: string): Float32Array {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return decodeF16(bytes.buffer);
}
