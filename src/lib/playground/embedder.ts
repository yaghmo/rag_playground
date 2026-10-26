/** bge-small-en-v1.5 in a module worker. Nothing here runs until the visitor asks to embed. */

export const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

/** Queries get the instruction prefix; passages are embedded as they are. */
export const prepareQuery = (text: string): string => QUERY_PREFIX + text;

export function normalize(v: Float32Array): Float32Array {
  let sum = 0;
  for (const x of v) sum += x * x;
  const n = Math.sqrt(sum);
  return n === 0 ? v : v.map((x) => x / n);
}

const DIM = 384;
const BATCH = 8;

type Reply =
  | { id: number; type: "progress"; done: number; total: number }
  | { id: number; type: "done"; vectors: Float32Array }
  | { id: number; type: "error"; reason: "model" | "memory" };

export interface Embedder {
  embed(
    texts: string[],
    kind: "query" | "passage",
    onProgress?: (done: number, total: number) => void,
  ): Promise<Float32Array[]>;
  dispose(): void;
}

export function createEmbedder(): Embedder {
  let worker: Worker | null = null;
  let nextId = 0;
  const pending = new Map<number, { resolve: (v: Float32Array[]) => void; reject: (e: Error) => void; onProgress?: (d: number, t: number) => void }>();

  const failAll = (reason: string) => {
    for (const p of pending.values()) p.reject(new Error(reason));
    pending.clear();
  };

  function start(): Worker {
    // created on the first embed(), i.e. on the visitor's action
    const w = new Worker(new URL("./embed.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<Reply>) => {
      const m = e.data;
      const p = pending.get(m.id);
      if (!p) return;
      if (m.type === "progress") return p.onProgress?.(m.done, m.total);
      pending.delete(m.id);
      if (m.type === "error") return p.reject(new Error(m.reason));
      p.resolve(Array.from({ length: m.vectors.length / DIM }, (_, i) => normalize(m.vectors.slice(i * DIM, (i + 1) * DIM))));
    };
    w.onerror = () => { failAll("model"); w.terminate(); worker = null; };
    return w;
  }

  return {
    embed(texts, kind, onProgress) {
      if (texts.length === 0) return Promise.resolve([]);
      worker ??= start();
      const id = nextId++;
      const inputs = kind === "query" ? texts.map(prepareQuery) : texts;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject, onProgress });
        worker!.postMessage({ id, texts: inputs, batch: BATCH });
      });
    },
    dispose() {
      failAll("model");
      worker?.terminate();
      worker = null;
    },
  };
}
