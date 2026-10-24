import { postDemo, type DemoResult } from "./demo";

export interface EmbedSize { dims: number; bytes: number; head: number[] }
export interface EmbedResponse { model: string; sizes: EmbedSize[]; source: "site" | "own" }

export type { Reason } from "./demo";
export type EmbedResult = DemoResult<EmbedResponse>;

function isEmbedResponse(x: unknown): x is EmbedResponse {
  const r = x as EmbedResponse;
  return !!r && Array.isArray(r.sizes) && r.sizes.every((s) => typeof s.dims === "number" && Array.isArray(s.head));
}

/** Ask the embed function for a live result; any failure comes back as a reason to keep the saved example. */
export function runEmbed(text: string, opts: { fetch: typeof fetch; ownKey?: string }): Promise<EmbedResult> {
  return postDemo("/api/embed", { text }, isEmbedResponse, opts);
}

/** What the demo shows after a run: the live result, or the saved example again. */
export function shown(result: EmbedResult, example: EmbedResponse): EmbedResponse {
  return result.kind === "live" ? result.data : example;
}

export function formatBytes(n: number, locale: "en" | "fr" = "en"): string {
  const [bytes, kb] = locale === "fr" ? ["octets", "Ko"] : ["bytes", "KB"];
  return n < 1024 ? `${n} ${bytes}` : `${Math.round(n / 1024)} ${kb}`;
}

/** Inline style for one number's bar: values are small, so ×8 makes them visible; the bar grows from the centre. */
export function barStyle(v: number): string {
  const m = Math.min(1, Math.abs(v * 8));
  const pct = (x: number) => `${Math.round(x * 100) / 100}%`;
  return `--l:${pct(v < 0 ? 50 - 50 * m : 50)};--w:${pct(50 * m)}`;
}
