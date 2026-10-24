import { postDemo, type DemoResult } from "./demo";

export interface ChunkSize { tokens: number; chunks: string[] }
export interface ChunkResponse { sizes: ChunkSize[] }

function isChunkResponse(x: unknown): x is ChunkResponse {
  const r = x as ChunkResponse;
  return !!r && Array.isArray(r.sizes) && r.sizes.length > 0
    && r.sizes.every((s) => typeof s.tokens === "number" && Array.isArray(s.chunks) && s.chunks.every((c) => typeof c === "string"));
}

/** Cut a text at two sizes with the live chunker; any failure keeps the saved example. */
export function runChunk(text: string, sizes: [number, number], opts: { fetch: typeof fetch }): Promise<DemoResult<ChunkResponse>> {
  return postDemo("/api/chunk", { text, sizes }, isChunkResponse, opts);
}
