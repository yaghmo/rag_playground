import type { Tier } from "./quiz";

export type CountEvent = "visit" | `quiz-${Tier}`;

const sent = new Set<string>();

/** Adds one to a daily total, once per page load and kind: a retried quiz keeps its first result. The live site only. */
export function count(event: CountEvent, opts: { fetch: typeof fetch; host: string } = { fetch, host: location.hostname }): void {
  const kind = event.split("-")[0];
  if (opts.host !== "rag-measured.vercel.app" || sent.has(kind)) return;
  sent.add(kind);
  const send = opts.fetch; // called bare: the browser's fetch throws when it is called as a method of another object
  void send("/api/count", { method: "POST", keepalive: true, body: JSON.stringify({ event }) }).catch(() => {});
}
