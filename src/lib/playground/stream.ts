/** Reading /api/answer as it streams: one JSON line per piece ({"t": text}), then {"done": true, "model"} or {"error"}. */

export interface Streamed { status: number; error?: string; answer?: { text: string; model: string } }

/** Calls `onText` with the whole answer so far after every piece. A stream that stops before its last line has failed (502). */
export async function readAnswerStream(body: ReadableStream<Uint8Array>, onText: (text: string) => void): Promise<Streamed> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let text = "";
  const read = (line: string): Streamed | undefined => {
    let m: { t?: unknown; done?: unknown; model?: unknown; error?: unknown };
    try { m = JSON.parse(line); } catch { return { status: 502 }; }
    if (typeof m.t === "string") { text += m.t; onText(text); return; }
    if (typeof m.error === "string") return { status: 502, error: m.error };
    if (m.done === true) return text.trim() ? { status: 200, answer: { text, model: String(m.model) } } : { status: 502 };
  };
  for (;;) {
    const { done, value } = await reader.read();
    pending += decoder.decode(value, { stream: !done });
    for (let end = pending.indexOf("\n"); end >= 0; end = pending.indexOf("\n")) {
      const line = pending.slice(0, end);
      pending = pending.slice(end + 1);
      const result = line && read(line);
      if (result) return result;
    }
    if (done) return { status: 502 };
  }
}

/** POSTs a question for a streamed answer. A refusal (bad body, no key, caps) comes back as plain JSON with its status, as without streaming. */
export async function postAnswerStream(
  payload: unknown, signal: AbortSignal, ownKey: string, onText: (text: string) => void,
): Promise<Streamed> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (ownKey.trim()) headers["X-Gemini-Key"] = ownKey.trim();
  let res: Response;
  try {
    res = await fetch("/api/answer", { method: "POST", headers, body: JSON.stringify({ ...(payload as object), stream: true }), signal });
  } catch (e) {
    if (signal.aborted) throw e;
    return { status: 0 }; // the request never reached the site
  }
  if (!res.body || !res.headers.get("content-type")?.includes("ndjson")) {
    const data = await res.json().catch(() => ({}));
    return { status: res.status, error: typeof data.error === "string" ? data.error : undefined };
  }
  try {
    return await readAnswerStream(res.body, onText);
  } catch (e) {
    if (signal.aborted) throw e;
    return { status: 502 }; // the connection broke mid-answer
  }
}
