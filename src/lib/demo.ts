export type Reason = "capped" | "window" | "bad-input" | "unavailable" | "error";
/** A failure carries only a reason; the page shows its own localized sentence for it. */
export type DemoResult<T> = { kind: "live"; data: T } | { kind: "example"; reason: Reason };

const REASONS: Partial<Record<number, Reason>> = { 429: "capped", 403: "window", 400: "bad-input", 503: "unavailable" };

/** POST to a demo function; any failure comes back as a reason to keep the saved example. */
export async function postDemo<T>(
  path: string,
  body: unknown,
  isT: (x: unknown) => x is T,
  opts: { fetch: typeof fetch; ownKey?: string },
): Promise<DemoResult<T>> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const own = opts.ownKey?.trim();
  if (own) headers["X-Gemini-Key"] = own;
  try {
    const res = await opts.fetch(path, { method: "POST", headers, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && isT(data)) return { kind: "live", data };
    return { kind: "example", reason: REASONS[res.status] ?? "error" };
  } catch {
    return { kind: "example", reason: "error" };
  }
}
