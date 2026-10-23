export interface EmbedSize { dims: number; bytes: number; head: number[] }
export interface EmbedResponse { model: string; sizes: EmbedSize[]; source: "site" | "own" }

export type EmbedResult =
  | { kind: "live"; data: EmbedResponse }
  | { kind: "example"; reason: "capped" | "window" | "error" | "bad-input"; message: string };

const REASONS: Partial<Record<number, "capped" | "window" | "bad-input">> = { 429: "capped", 403: "window", 400: "bad-input" };
const FALLBACK = "The live demo did not answer. Showing the saved example.";

function isEmbedResponse(x: unknown): x is EmbedResponse {
  const r = x as EmbedResponse;
  return !!r && Array.isArray(r.sizes) && r.sizes.every((s) => typeof s.dims === "number" && Array.isArray(s.head));
}

/** Ask the embed function for a live result; any failure comes back as a reason to keep the saved example. */
export async function runEmbed(text: string, opts: { fetch: typeof fetch; ownKey?: string }): Promise<EmbedResult> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const own = opts.ownKey?.trim();
  if (own) headers["X-Gemini-Key"] = own;
  try {
    const res = await opts.fetch("/api/embed", { method: "POST", headers, body: JSON.stringify({ text }) });
    const body = await res.json().catch(() => ({}));
    if (res.ok && isEmbedResponse(body)) return { kind: "live", data: body };
    const reason = REASONS[res.status] ?? "error";
    const message = typeof body?.error === "string" && reason !== "error" ? body.error : FALLBACK;
    return { kind: "example", reason, message };
  } catch {
    return { kind: "example", reason: "error", message: FALLBACK };
  }
}

export function formatBytes(n: number): string {
  return n < 1024 ? `${n} bytes` : `${Math.round(n / 1024)} KB`;
}

/** Inline style for one number's bar: values are small, so ×8 makes them visible; the bar grows from the centre. */
export function barStyle(v: number): string {
  const m = Math.min(1, Math.abs(v * 8));
  const pct = (x: number) => `${Math.round(x * 100) / 100}%`;
  return `--l:${pct(v < 0 ? 50 - 50 * m : 50)};--w:${pct(50 * m)}`;
}
