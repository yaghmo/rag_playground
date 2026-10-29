/// <reference lib="webworker" />
// transformers.js is loaded at runtime from a pinned jsDelivr URL (not bundled, not installed). The .min.js build
// carries onnxruntime; the .web builds import "onnxruntime-web/webgpu" by bare name, which a browser cannot resolve.
const TRANSFORMERS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.1/dist/transformers.min.js";
const MODEL = "Xenova/bge-small-en-v1.5"; // dtype "q8" -> onnx/model_quantized.onnx (34,014,426 bytes)

type Extractor = (texts: string[], opts: { pooling: "cls"; normalize: boolean }) => Promise<{ data: Float32Array }>;

let extractor: Promise<Extractor> | null = null;

function load(): Promise<Extractor> {
  extractor ??= (async () => {
    const tf = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ TRANSFORMERS);
    tf.env.allowLocalModels = false;
    return (await tf.pipeline("feature-extraction", MODEL, { dtype: "q8" })) as Extractor;
  })();
  return extractor;
}

const looksLikeMemory = (e: unknown) => /memory|alloc|oom|out of/i.test(String((e as Error)?.message ?? e));

self.onmessage = async (e: MessageEvent<{ id: number; texts: string[]; batch: number }>) => {
  const { id, texts, batch } = e.data;
  let run: Extractor;
  try {
    run = await load();
  } catch {
    extractor = null; // let the next click retry the download
    self.postMessage({ id, type: "error", reason: "model" });
    return;
  }
  try {
    const out = new Float32Array(texts.length * 384);
    for (let i = 0; i < texts.length; i += batch) {
      // CLS pooling + L2 normalize: what bge-small's GGUF (pooling_type=CLS) does in the lab
      const t = await run(texts.slice(i, i + batch), { pooling: "cls", normalize: true });
      out.set(t.data, i * 384);
      self.postMessage({ id, type: "progress", done: Math.min(i + batch, texts.length), total: texts.length });
    }
    self.postMessage({ id, type: "done", vectors: out }, [out.buffer]);
  } catch (err) {
    self.postMessage({ id, type: "error", reason: looksLikeMemory(err) ? "memory" : "model" });
  }
};
