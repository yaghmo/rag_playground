/**
 * Reading a visitor's PDF in their browser: pdf.js for the text layer, and on request
 * Granite-Docling (in granite.worker.ts, WebGPU) for a second reading from page images.
 * The file never leaves the computer. Nothing loads until one of the readers is called.
 */
import { doctagsToMarkdown } from "./doctags";
import { stallTimer } from "./stall";

export const PAGE_BREAK = "<!-- page-break -->"; // what /api/chunk (pages mode) splits pages on
export const MAX_PAGES = 100;

export const joinPages = (pages: string[]): string => pages.join(`\n\n${PAGE_BREAK}\n\n`);

// pdf.js is loaded at runtime from a pinned jsDelivr URL (not bundled, not installed);
// a cross-origin workerSrc is wrapped in a blob import by pdf.js itself.
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.4.299/build/pdf.min.mjs";
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.4.299/build/pdf.worker.min.mjs";

export type TextItem = { str?: string; hasEOL?: boolean; transform?: number[]; width?: number; height?: number };
export interface PdfPage {
  getTextContent(): Promise<{ items: TextItem[] }>;
  getViewport(o: { scale: number }): { width: number; height: number };
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }): { promise: Promise<void> };
  cleanup(): void;
}
interface PdfDoc {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
  destroy(): Promise<void>;
}

/** Opens the file, refusing it before any page is read: "locked", "pages" or "failed". */
export async function openPdf(file: File): Promise<PdfDoc> {
  let doc: PdfDoc;
  try {
    const pdfjs = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ PDFJS);
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const pdf = await task.promise;
    // pdf.js 6 puts destroy() on the loading task, not on the document
    doc = { numPages: pdf.numPages, getPage: (n: number) => pdf.getPage(n), destroy: () => task.destroy() };
  } catch (e) {
    throw new Error((e as Error)?.name === "PasswordException" ? "locked" : "failed");
  }
  if (doc.numPages > MAX_PAGES) {
    await doc.destroy().catch(() => {});
    throw new Error("pages");
  }
  return doc;
}

export async function readPdf(file: File, onPage?: (n: number, of: number) => void): Promise<{ pages: number; text: string }> {
  const doc = await openPdf(file);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      onPage?.(n, doc.numPages);
      const page = await doc.getPage(n);
      const { items } = await page.getTextContent();
      pages.push(items.map((i) => (i.str ?? "") + (i.hasEOL ? "\n" : "")).join("").trim());
      page.cleanup();
    }
    // a scan has no text layer: say so with an empty text rather than empty pages
    return { pages: doc.numPages, text: pages.some(Boolean) ? joinPages(pages) : "" };
  } finally {
    await doc.destroy().catch(() => {});
  }
}

type GpuNavigator = {
  gpu?: { requestAdapter(o?: { powerPreference: "high-performance" }): Promise<{ features: { has(f: string): boolean }; info?: { vendor?: string } } | null> };
  userAgentData?: { mobile?: boolean };
};

export const isDesktopish = ({ coarsePointer, mobile }: { coarsePointer: boolean; mobile: boolean }): boolean =>
  !coarsePointer && !mobile;

/** A computer with WebGPU and fp16 shaders: the q4f16 parts of Granite-Docling need both. */
export async function hasWebGPU(): Promise<boolean> {
  try {
    const nav = navigator as unknown as GpuNavigator;
    // phones and tablets can have WebGPU too, but a ~210 MB model there likely runs out of memory
    if (!isDesktopish({ coarsePointer: matchMedia("(pointer: coarse)").matches, mobile: nav.userAgentData?.mobile === true })) return false;
    const adapter = await nav.gpu?.requestAdapter(HIGH_PERFORMANCE);
    return !!adapter && adapter.features.has("shader-f16");
  } catch {
    return false;
  }
}

const HIGH_PERFORMANCE = { powerPreference: "high-performance" } as const; // Chrome then picks the discrete card on a two-GPU laptop, where it honours it

/** True when the adapter this browser hands out, asked for high performance, is still an Intel one: the page can tell the visitor how to switch. */
export async function onIntelGpu(): Promise<boolean> {
  try {
    const nav = navigator as unknown as GpuNavigator;
    const adapter = await nav.gpu?.requestAdapter(HIGH_PERFORMANCE);
    return adapter?.info?.vendor?.toLowerCase() === "intel";
  } catch {
    return false;
  }
}

type Reply =
  | { id: number; type: "done"; doctags: string }
  | { id: number; type: "error" }
  | { type: "download"; loaded: number; total: number };

let worker: Worker | null = null;
let reportDownload: ((loaded: number, total: number) => void) | undefined; // the current reading's
let nextId = 0;
const pending = new Map<number, { resolve: (s: string) => void; reject: (e: Error) => void }>();

function failAll() {
  for (const p of pending.values()) p.reject(new Error("failed"));
  pending.clear();
  worker?.terminate();
  worker = null; // the next reading starts a fresh worker
}

const PAGE_STALL_MS = 120_000; // a page that takes longer than this on a slow GPU ends the Granite reading: the browser reading stays
const stalls = new Set<{ poke(): void; stop(): void }>(); // the first page also waits for the model download: its progress restarts the countdown

function granite(image: ImageData): Promise<string> {
  if (!worker) {
    // created on the visitor's first Granite reading; kept so the model stays loaded
    worker = new Worker(new URL("./granite.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Reply>) => {
      const m = e.data;
      if (m.type === "download") { stalls.forEach((t) => t.poke()); return reportDownload?.(m.loaded, m.total); }
      // any error (stalled download, out of memory) drops the worker and the model it holds on the GPU
      if (m.type === "error") return failAll();
      const p = pending.get(m.id);
      pending.delete(m.id);
      p?.resolve(m.doctags);
    };
    worker.onerror = failAll;
    worker.onmessageerror = failAll;
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const stall = stallTimer(PAGE_STALL_MS, failAll);
    stall.poke();
    stalls.add(stall);
    const done = () => { stall.stop(); stalls.delete(stall); };
    pending.set(id, { resolve: (d) => { done(); resolve(d); }, reject: (e) => { done(); reject(e); } });
    worker!.postMessage({ id, width: image.width, height: image.height, data: image.data.buffer }, [image.data.buffer]);
  });
}

const LONGEST_EDGE = 2048; // the processor's size.longest_edge: rendering larger is wasted

async function pageImage(page: PdfPage): Promise<ImageData> {
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: LONGEST_EDGE / Math.max(base.width, base.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext("2d")!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width = canvas.height = 0; // free the 2048 px bitmap now, not at garbage collection
  return image;
}

export async function readWithGranite(
  file: File,
  onPage: (n: number, of: number) => void,
  onDownload?: (loaded: number, total: number) => void,
): Promise<string> {
  if (!(await hasWebGPU())) throw new Error("webgpu");
  reportDownload = onDownload;
  const doc = await openPdf(file);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      onPage(n, doc.numPages);
      let image: ImageData;
      try {
        const page = await doc.getPage(n);
        image = await pageImage(page);
        page.cleanup();
      } catch {
        throw new Error("failed");
      }
      pages.push(doctagsToMarkdown(await granite(image)));
    }
    return joinPages(pages);
  } finally {
    await doc.destroy().catch(() => {});
  }
}
