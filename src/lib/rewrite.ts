import { postDemo, type DemoResult } from "./demo";

export interface Turn { role: "user" | "assistant"; content: string }
export interface Search { query: string; hints: string }
export interface RewriteResponse { model: string; searches: Search[]; source: "site" | "own" }

function isRewriteResponse(x: unknown): x is RewriteResponse {
  const r = x as RewriteResponse;
  return !!r && typeof r.model === "string" && Array.isArray(r.searches) && r.searches.length > 0
    && r.searches.every((s) => typeof s.query === "string" && s.query.trim() !== "" && typeof s.hints === "string");
}

/** Ask the rewrite function for the searches a follow-up becomes; any failure keeps the saved example. */
export function runRewrite(history: Turn[], followUp: string, opts: { fetch: typeof fetch; ownKey?: string }): Promise<DemoResult<RewriteResponse>> {
  return postDemo("/api/rewrite", { history, followUp }, isRewriteResponse, opts);
}
