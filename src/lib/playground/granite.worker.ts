/// <reference lib="webworker" />
// transformers.js is loaded at runtime from a pinned jsDelivr URL (not bundled, not installed).
// Calls follow IBM's demo Space ibm-granite/granite-docling-258M-WebGPU (index.html).
export {}; // a module, so its names stay out of embed.worker.ts's global scope
const TRANSFORMERS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.1/dist/transformers.web.min.js";
const MODEL = "onnx-community/granite-docling-258M-ONNX";
// onnx + onnx_data per part: 55,069,555 + 57,803,514 + 93,636,366 bytes (plus tokenizer/config 4,154,009)
const DTYPE = { vision_encoder: "q4f16", embed_tokens: "int8", decoder_model_merged: "q4f16" };
const PROMPT = "Convert this page to docling.";

/* eslint-disable @typescript-eslint/no-explicit-any -- the CDN module has no types here */
let loaded: Promise<{ tf: any; processor: any; model: any }> | null = null;

function load() {
  loaded ??= (async () => {
    const tf = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ TRANSFORMERS);
    tf.env.allowLocalModels = false;
    const [processor, model] = await Promise.all([
      tf.AutoProcessor.from_pretrained(MODEL),
      tf.AutoModelForVision2Seq.from_pretrained(MODEL, { dtype: DTYPE, device: "webgpu" }),
    ]);
    return { tf, processor, model };
  })();
  return loaded;
}

self.onmessage = async (e: MessageEvent<{ id: number; width: number; height: number; data: ArrayBuffer }>) => {
  const { id, width, height, data } = e.data;
  try {
    const { tf, processor, model } = await load();
    const image = new tf.RawImage(new Uint8ClampedArray(data), width, height, 4);
    const messages = [{ role: "user", content: [{ type: "image" }, { type: "text", text: PROMPT }] }];
    const text = processor.apply_chat_template(messages, { add_generation_prompt: true });
    const inputs = await processor(text, [image], { do_image_splitting: true });
    const ids = await model.generate({ ...inputs, max_new_tokens: 4096 });
    // DocTags are special tokens: keep them, as the demo's streamer does
    const [doctags] = processor.batch_decode(ids.slice(null, [inputs.input_ids.dims.at(-1), null]), { skip_special_tokens: false });
    self.postMessage({ id, type: "done", doctags });
  } catch {
    loaded = null; // let the next reading retry the download
    self.postMessage({ id, type: "error" });
  }
};
