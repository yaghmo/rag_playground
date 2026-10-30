/// <reference lib="webworker" />
// transformers.js is loaded at runtime from a pinned jsDelivr URL (not bundled, not installed).
// Calls follow IBM's demo Space ibm-granite/granite-docling-258M-WebGPU (index.html).
import { stallTimer } from "./stall";

const TRANSFORMERS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.1/dist/transformers.min.js";
const MODEL = "onnx-community/granite-docling-258M-ONNX";
// onnx + onnx_data per part: 55,069,555 + 57,803,514 + 93,636,366 bytes (plus tokenizer/config 4,154,009)
const DTYPE = { vision_encoder: "q4f16", embed_tokens: "int8", decoder_model_merged: "q4f16" };
const PROMPT = "Convert this page to docling.";

/* eslint-disable @typescript-eslint/no-explicit-any -- the CDN module has no types here */
let loaded: Promise<{ tf: any; processor: any; model: any }> | null = null;

const STALL_MS = 60_000;

/** Downloads (about 210 MB) once. A minute with no progress event fails the load. */
function load(id: number) {
  loaded ??= (async () => {
    const files: Record<string, { loaded: number; total: number }> = {};
    const stall = stallTimer(STALL_MS, () => {
      // the main thread drops this worker on any error, which settles every pending page
      self.postMessage({ id, type: "error" });
      self.close();
    });
    const progress_callback = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      stall.poke();
      if (p.status !== "progress" || !p.file || p.loaded === undefined || p.total === undefined) return;
      files[p.file] = { loaded: p.loaded, total: p.total };
      const all = Object.values(files);
      self.postMessage({ type: "download", loaded: all.reduce((s, f) => s + f.loaded, 0), total: all.reduce((s, f) => s + f.total, 0) });
    };
    stall.poke();
    try {
      const tf = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ TRANSFORMERS);
      tf.env.allowLocalModels = false;
      // onnxruntime-web asks the browser for this adapter; on a laptop with two GPUs that is the discrete one (deprecated flag, harmless if gone)
      if (tf.env.backends?.onnx?.webgpu) tf.env.backends.onnx.webgpu.powerPreference = "high-performance";
      const [processor, model] = await Promise.all([
        tf.AutoProcessor.from_pretrained(MODEL, { progress_callback }),
        tf.AutoModelForVision2Seq.from_pretrained(MODEL, { dtype: DTYPE, device: "webgpu", progress_callback }),
      ]);
      return { tf, processor, model };
    } finally {
      stall.stop();
    }
  })();
  return loaded;
}

self.onmessage = async (e: MessageEvent<{ id: number; width: number; height: number; data: ArrayBuffer }>) => {
  const { id, width, height, data } = e.data;
  try {
    const { tf, processor, model } = await load(id);
    const image = new tf.RawImage(new Uint8ClampedArray(data), width, height, 4);
    const messages = [{ role: "user", content: [{ type: "image" }, { type: "text", text: PROMPT }] }];
    const text = processor.apply_chat_template(messages, { add_generation_prompt: true });
    const inputs = await processor(text, [image], { do_image_splitting: true });
    const ids = await model.generate({ ...inputs, max_new_tokens: 4096 });
    // DocTags are special tokens: keep them, as the demo's streamer does
    const [doctags] = processor.batch_decode(ids.slice(null, [inputs.input_ids.dims.at(-1), null]), { skip_special_tokens: false });
    self.postMessage({ id, type: "done", doctags });
  } catch {
    self.postMessage({ id, type: "error" });
  }
};
