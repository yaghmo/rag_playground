"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/t";
import { fill, type notebook } from "@/lib/notebook.content";
import { Bm25 } from "@/lib/playground/bm25";
import { createEmbedder, type Embedder } from "@/lib/playground/embedder";
import { decodeF16Base64 } from "@/lib/playground/fp16";
import { pushLog, type LogLine } from "@/lib/playground/log";
import { fitPassages, retrieve, Runner, stateOf, type LiveState } from "@/lib/playground/notebook";
import { postAnswerStream } from "@/lib/playground/stream";
import { GRANITE_MAX_PAGES, graniteAllowed, graniteOn, uploadsOn } from "@/lib/playground/flags";
import { GpuDialog } from "./GpuDialog";
import { hasWebGPU, onIntelGpu, readPdf, readWithGranite } from "@/lib/playground/read";
import type { Library, Settings, Size } from "@/lib/playground/types";
import { NotebookTuning, NotebookUpload } from "./NotebookSources";
import { NotebookChat, NotebookPrepared } from "./NotebookChat";
import s from "./Notebook.module.css";

export type Copy = (typeof notebook)["en"];
export type Reading = "browser" | "docling" | "granite";
export interface Chunk { text: string; page: number; tokens: number }
export interface LibFile { size: Size; chunks: Chunk[]; vectors: string }
/** A passage as the page shows it: `page` is the report's own page. */
export interface Shown { text: string; page: number; tokens: number; rank: number }
export interface Prepared {
  id: string; question: string; reference: string; vector: string;
  saved: { setting: Settings; answer: string; model: string; date: string };
  savedPassages: Shown[];
}
export interface Ask { text: string; prepared?: Prepared }
export interface Turn {
  id: number; ask: Ask; settings: Settings; busy: boolean; english: boolean;
  queries?: string[]; planFailed?: boolean; savedVector?: boolean; passages?: Shown[];
  file?: File; // the upload to draw cited pages from, set for the browser reading only
  state?: LiveState; answer?: { text: string; model: string }; error?: string;
}
type Upload = Extract<Doc, { kind: "upload" }>;
type Doc =
  | { kind: "sample" }
  | { kind: "upload"; id: number; file: File; name: string; pages: number; cuts: Partial<Record<Reading, Record<Size, Chunk[]>>> };
interface Ready { lib: Library; bm25: Bm25 }

const SIZES: Size[] = [128, 256, 512];
// shortcut: api/_lib/http.py read_json refuses a body over 16,384 bytes; this leaves room, raise both together
const MAX_BODY = 16_000;
const DEFAULT: Settings = { size: 256, mode: "hybrid", plan: true, passages: 3 };

function ready(chunks: Chunk[], vectors: Float32Array, size: Size): Ready {
  const lib: Library = {
    size, docs: [{ name: "doc", title: "", kind: "report" }],
    chunks: chunks.map((c) => ({ doc: 0, page: c.page, text: c.text, tokens: c.tokens })), vectors,
  };
  return { lib, bm25: new Bm25(chunks.map((c) => c.text)) };
}

/** Settles with `p`, or rejects as soon as the run is aborted (a worker's job cannot be cancelled, only dropped). */
const until = <T,>(p: Promise<T>, signal: AbortSignal) => new Promise<T>((resolve, reject) => {
  signal.throwIfAborted();
  signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  p.then(resolve, reject);
});

async function post(path: string, body: unknown, signal: AbortSignal, ownKey = ""): Promise<{ status: number; data: Record<string, unknown> }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (ownKey.trim()) headers["X-Gemini-Key"] = ownKey.trim();
  try {
    const res = await fetch(path, { method: "POST", headers, body: JSON.stringify(body), signal });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  } catch (e) {
    if (signal.aborted) throw e;
    return { status: 0, data: {} };
  }
}

/** Cuts a reading at the three sizes in one call: each size is then a switch away, with no new request. */
async function cut(text: string, signal: AbortSignal): Promise<Record<Size, Chunk[]>> {
  const { status, data } = await post("/api/chunk", { text, sizes: SIZES, pages: true }, signal);
  if (status !== 200 || !Array.isArray(data.sizes)) throw new Error(stateOf(status, data.error as string) === "client" ? "client" : "cut");
  const out = {} as Record<Size, Chunk[]>;
  for (const z of data.sizes as { tokens: Size; chunks: { content: string; page: number | null; tokens: number }[] }[]) {
    out[z.tokens] = z.chunks.map((c) => ({ text: c.content, page: c.page ?? 1, tokens: c.tokens })) // a one-page file has no page break, so no page: it is page 1;
  }
  return out;
}

export function Notebook({ locale, c, source, reportPages, initial, questions }: {
  locale: Locale; c: Copy; source: string; reportPages: number[]; initial: LibFile; questions: Prepared[];
}) {
  const [settings, setSettings] = useState<Settings>(DEFAULT);
  const [reading, setReading] = useState<Reading>("browser");
  const [doc, setDoc] = useState<Doc>({ kind: "sample" });
  // the passages on screen: the ready-made report at 256 until a switch changes it, so they are in the server HTML
  const [chunks, setChunks] = useState<Chunk[]>(initial.chunks);
  const [status, setStatus] = useState(""); // what the Sources side is doing, or why it stopped
  const [log, setLog] = useState<LogLine[]>([]); // the steps of the last upload, as they happened
  const [graniteOffer, setGraniteOffer] = useState<"ask" | "scan" | null>(null);
  const [scan, setScan] = useState<{ file: File; pages: number } | null>(null); // a file with no text, waiting for Granite-Docling
  const [turns, setTurns] = useState<Turn[]>([]);
  const [step, setStep] = useState(""); // what the current question is waiting on
  const [ownKey, setOwnKey] = useState(""); // component state only: gone with the tab
  const [modelReady, setModelReady] = useState(false);
  const [intelGpu, setIntelGpu] = useState(false); // the browser is on an Intel GPU: show how to switch to the graphics card
  useEffect(() => { if (graniteOn && uploadsOn) onIntelGpu().then(setIntelGpu); }, []);
  const [graniteBusy, setGraniteBusy] = useState(false); // a Granite reading is running: its progress shows beside the switch
  const [gpuWarn, setGpuWarn] = useState(false); // the Intel pop-up: asked as soon as Granite-Docling is chosen
  const [staged, setStaged] = useState<File | null>(null); // a chosen file, not processed until the visitor says so
  const [wantGranite, setWantGranite] = useState(false); // chosen before an upload: the next file is read with Granite-Docling as well
  const onProceed = useRef<() => void>(() => {});
  /** Runs `go` now, or after the visitor accepts the slow-GPU pop-up. */
  function askGpu(go: () => void) {
    if (!intelGpu) return go();
    onProceed.current = go;
    setGpuWarn(true);
  }

  const runner = useRef(new Runner());
  const last = useRef<Ask | null>(null); // the question a switch asks again
  const embedder = useRef<Embedder | null>(null);
  const libs = useRef(new Map<string, { p: Promise<Ready>; signal?: AbortSignal }>());
  const turnId = useRef(0);
  const docId = useRef(0);
  const current = useRef<Doc>({ kind: "sample" }); // the document on screen, for progress that outlives its run
  // the planner reads only the question: planned once per document and question, not again on every switch
  const plans = useRef(new Map<string, string[]>());
  const sampleReady = useMemo(() => ready(initial.chunks, decodeF16Base64(initial.vectors), initial.size), [initial]);

  /** Shows a step as the status and adds it to the log (a repeated step updates its line). */
  function say(key: string, text: string) {
    setStatus(text);
    setLog((l) => pushLog(l, key, text));
  }

  const shownPage = (d: Doc, page: number) => (d.kind === "sample" ? reportPages[page - 1] ?? page : page);

  function embed(texts: string[], kind: "query" | "passage", onProgress?: (n: number, of: number) => void) {
    embedder.current ??= createEmbedder(); // the 34 MB download starts here, on the visitor's question or file
    return embedder.current.embed(texts, kind, onProgress).then((v) => { setModelReady(true); return v; });
  }

  /** The searchable passages for a document, reading and size; each is built once and kept for the tab. */
  function library(d: Doc, rd: Reading, size: Size, signal: AbortSignal): Promise<Ready> {
    const key = `${d.kind === "sample" ? "sample" : d.id}|${rd}|${size}`;
    if (d.kind === "sample" && rd === "browser" && size === initial.size) return Promise.resolve(sampleReady);
    const hit = libs.current.get(key);
    if (hit && !hit.signal?.aborted) return until(hit.p, signal);
    let p: Promise<Ready>;
    if (d.kind === "sample") {
      // a fetch belongs to its run: an aborted one is dropped from the cache and fetched again next time
      p = fetch(`/playground/sample/${rd}-${size}.json`, { signal }).then((r) => r.json() as Promise<LibFile>)
        .then((f) => ready(f.chunks, decodeF16Base64(f.vectors), size));
      libs.current.set(key, { p, signal });
    } else {
      const cs = d.cuts[rd]?.[size] ?? [];
      if (!modelReady) say("embed", c.embedder.loading);
      p = embed(cs.map((x) => x.text), "passage", (n, of) => { if (current.current === d) say("embed", fill(c.embedder.progress, { n, of })); })
        .then((vs) => {
          const flat = new Float32Array(vs.length * 384);
          vs.forEach((v, i) => flat.set(v, i * 384));
          return ready(cs, flat, size);
        });
      libs.current.set(key, { p });
    }
    p.catch(() => libs.current.delete(key));
    return until(p, signal);
  }

  async function answer(id: number, q: Ask, st: Settings, d: Doc, rd: Reading, r: Ready, signal: AbortSignal): Promise<Partial<Turn>> {
    let queries = [q.text];
    let planFailed = false;
    const planKey = `${d.kind === "sample" ? "sample" : d.id}|${q.text}`;
    if (st.plan && plans.current.has(planKey)) queries = plans.current.get(planKey)!;
    else if (st.plan) {
      setStep(c.ask.planning);
      const res = await post("/api/rewrite", { history: [], followUp: q.text }, signal, ownKey);
      const planned = Array.isArray(res.data.searches)
        ? (res.data.searches as { query?: unknown }[]).map((x) => String(x.query ?? "").trim()).filter(Boolean) : [];
      if (res.status === 200 && planned.length) plans.current.set(planKey, (queries = planned));
      else planFailed = true;
    }
    setStep(c.ask.searching);
    const own = q.prepared && d.kind === "sample" ? decodeF16Base64(q.prepared.vector) : null;
    // a prepared question searches with its shipped numbers until the visitor has the search model
    const keywords = st.mode === "keyword"; // BM25 alone: no numbers needed, so no 34 MB download
    const savedVector = !keywords && !!own && !modelReady && queries.some((x) => x !== q.text);
    let vectors: Float32Array[];
    if (keywords) vectors = queries.map(() => new Float32Array(384));
    else if (own && (savedVector || queries.every((x) => x === q.text))) vectors = queries.map(() => own);
    else {
      if (!modelReady) setStep(c.embedder.loading);
      vectors = await until(embed(queries, "query"), signal);
    }
    const hits = retrieve(r.lib, r.bm25, queries.map((text, i) => ({ text, vector: vectors[i] })), st);
    const passages = hits.map(({ chunk, rank }) => {
      const x = r.lib.chunks[chunk];
      return { text: x.text, page: shownPage(d, x.page ?? 0), tokens: x.tokens, rank };
    });
    setStep(c.ask.answering);
    const sent = fitPassages(passages.map((p) => ({ text: p.text, page: p.page })), q.text, MAX_BODY);
    // the answer shows as Gemini writes it; the cited passages are already known, so they show with the first words
    const res = await postAnswerStream({ question: q.text, passages: sent }, signal, ownKey, (text) => {
      if (!signal.aborted) setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, passages, answer: { text, model: "" } } : t)));
    });
    const state = stateOf(res.status, res.error);
    const ok = state === "ok" && !!res.answer;
    return {
      queries: st.plan && !planFailed ? queries : undefined, planFailed, savedVector, passages,
      file: d.kind === "upload" && rd === "browser" ? d.file : undefined,
      state: ok ? "ok" : state === "ok" ? "failed" : state,
      answer: ok ? res.answer : undefined, // a failure after some words drops them: the state says why
    };
  }

  /** One run: the passages for these switches, then the last question asked again. A newer run drops this one. */
  /** Resolves when the run ends, however it ends (done, dropped for a newer run, or failed). */
  function go(st: Settings, rd: Reading, d: Doc, ask: Ask | null): Promise<void> {
    const id = ++turnId.current;
    setTurns((ts) => {
      const kept = ts.filter((t) => !t.busy); // a run still waiting is superseded
      return ask ? [{ id, ask, settings: st, busy: true, english: d.kind === "sample" }, ...kept] : kept;
    });
    setStep("");
    // an upload's passages are cut already: the list and counts change at once, the numbers follow
    const cuts = d.kind === "upload" ? d.cuts[rd]?.[st.size] : undefined;
    if (cuts) setChunks(cuts);
    return runner.current.run(async (signal) => {
      const r = await library(d, rd, st.size, signal);
      signal.throwIfAborted();
      if (d.kind === "upload") say("ready", fill(c.log.ready, { name: d.name })); // asked again or not, the log ends on this line
      else if (rd === "docling") say("ready", c.log.readyDocling);
      else setLog([]); // back on the browser reading of the report: nothing left to say
      setChunks(r.lib.chunks.map((x) => ({ text: x.text, page: x.page ?? 0, tokens: x.tokens })));
      setStatus("");
      return ask ? answer(id, ask, st, d, rd, r, signal) : {};
    }).then((res) => {
      if (res === undefined) return;
      setStep("");
      if (ask) setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...res, busy: false } : t)));
    }).catch((e: Error) => {
      const why = e.message === "memory" ? c.embedder.memory : e.message === "model" ? c.embedder.model : c.file.loadFailed;
      setStep("");
      if (ask) setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, busy: false, error: why } : t)));
      else setStatus(why);
    });
  }

  function ask(q: Ask) {
    last.current = q;
    go(settings, reading, doc, q);
  }

  function change(next: Settings) {
    setSettings(next);
    go(next, reading, doc, last.current);
  }

  async function switchReading(rd: Reading) {
    if (rd === "granite" && !(doc.kind === "upload" && doc.cuts.granite)) {
      // say why before offering a 211 MB download this browser could not run
      if (await hasWebGPU()) askGpu(() => readGranite());
      else setStatus(c.granite.noGpu);
      return;
    }
    setGraniteOffer(null);
    setReading(rd);
    go(settings, rd, doc, last.current);
  }

  /** The optional box beside the upload: read the next file with Granite-Docling too. Checked only on a computer that can run it. */
  async function toggleGranite(on: boolean) {
    if (!on) return setWantGranite(false);
    if (!(await hasWebGPU())) return setStatus(c.granite.noGpu);
    askGpu(() => { setStatus(""); setWantGranite(true); });
  }

  /** A new document: the questions about the old one no longer apply. */
  function open(d: Doc, rd: Reading): Promise<void> {
    last.current = null;
    current.current = d;
    setTurns([]);
    setDoc(d);
    setReading(rd);
    return go(settings, rd, d, null);
  }

  /** The Sources side starts a run of its own: a question still waiting is dropped with the run it was in. */
  function dropWaiting() {
    setTurns((ts) => ts.filter((t) => !t.busy));
    setStep("");
  }

  function process() {
    const file = staged;
    setStaged(null);
    if (file) void upload(file);
  }

  async function upload(file: File) {
    dropWaiting();
    setGraniteOffer(null);
    setScan(null);
    setLog([]);
    say("read", fill(c.file.reading, { name: file.name }));
    let why = "";
    const res = await runner.current.run(async (signal) => {
      const { pages, text } = await readPdf(file, (n, of) => { if (!signal.aborted) say("read", fill(c.log.readPage, { n, of })); });
      signal.throwIfAborted();
      if (!text) return { pages, cuts: null };
      say("cut", c.file.cutting);
      return { pages, cuts: await cut(text, signal) };
    }).catch((e: Error) => {
      why = { pages: c.file.pages, locked: c.file.locked, client: c.states.client, cut: c.file.cutFailed }[e.message] ?? c.file.failed;
    });
    if (why) return setStatus(why);
    if (!res) return;
    if (!res.cuts) {
      // a scan: no text layer; Granite-Docling reads page pictures, where this browser can run it
      say("scan", graniteOn ? c.file.scan : `${c.file.scan} ${c.granite.off}`);
      if (graniteOn && graniteAllowed(res.pages) && await hasWebGPU()) {
        setScan({ file, pages: res.pages });
        setGraniteOffer("scan");
      }
      return;
    }
    const uploaded: Upload = { kind: "upload", id: ++docId.current, file, name: file.name, pages: res.pages, cuts: { browser: res.cuts } };
    await open(uploaded, "browser"); // Granite starts a run of its own, which would drop this one before its ready line
    // Granite-Docling was chosen before the upload (and its warning accepted): read the file with it once the browser reading is ready
    if (wantGranite && graniteOn && graniteAllowed(res.pages) && await hasWebGPU()) await readGranite(uploaded);
  }

  async function readGranite(target?: Upload) {
    setGraniteBusy(true);
    try { await runGranite(target); } finally { setGraniteBusy(false); }
  }

  async function runGranite(target?: Upload) {
    const d: Doc | null = target ?? (scan ? { kind: "upload", id: ++docId.current, file: scan.file, name: scan.file.name, pages: scan.pages, cuts: {} }
      : doc.kind === "upload" ? doc : null);
    if (!d) return;
    dropWaiting();
    setScan(null);
    if (scan) setLog([]);
    if (!(await hasWebGPU())) {
      setGraniteOffer(null);
      return setStatus(c.granite.noGpu);
    }
    setGraniteOffer(null);
    let why = "";
    const cuts = await runner.current.run(async (signal) => {
      const text = await readWithGranite(
        d.file,
        (n, of) => { if (!signal.aborted) say("read", fill(c.granite.page, { n, of })); },
        (loaded, total) => { if (!signal.aborted) say("download", fill(c.granite.downloading, { n: Math.round(loaded / 1e6), of: Math.round(total / 1e6) })); },
      );
      signal.throwIfAborted();
      say("cut", c.file.cutting);
      return cut(text, signal);
    }).catch((e: Error) => {
      why = e.message === "webgpu" ? c.granite.noGpu : e.message === "client" ? c.states.client : c.granite.failed;
    });
    if (why) return say("failed", why);
    if (!cuts) return;
    const next: Doc = { ...d, cuts: { ...d.cuts, granite: cuts } };
    // same document, a second reading: the question stays and is asked again on the new passages
    if (d.cuts.browser) {
      current.current = next;
      setDoc(next);
      setReading("granite");
      go(settings, "granite", next, last.current);
    } else open(next, "granite");
  }

  function backToSample() {
    setStaged(null);
    setGraniteOffer(null);
    setScan(null);
    setStatus("");
    setLog([]);
    open({ kind: "sample" }, "browser");
  }

  const lastState = turns.find((t) => !t.busy)?.state;
  const sample = doc.kind === "sample";
  const graniteNote = sample ? undefined : !graniteOn ? c.granite.off
    : !graniteAllowed(doc.pages) ? fill(c.granite.tooLong, { n: GRANITE_MAX_PAGES }) : undefined;
  const shownChunks = chunks.map((x) => ({ ...x, page: shownPage(doc, x.page) }));

  return (
    <div className={`${s.notebook} wide`} data-ui>
      <GpuDialog c={c} open={gpuWarn} onProceed={() => onProceed.current()} onClose={() => setGpuWarn(false)} />
      <NotebookTuning
        c={c} locale={locale}
        title={sample ? c.report : doc.name} source={sample ? source : undefined}
        pages={sample ? reportPages.length : doc.pages}
        chunks={shownChunks}
        readings={sample ? ["browser", "docling"] : graniteNote ? ["browser"] : ["browser", "granite"]}
        graniteNote={graniteNote} gpuTip={intelGpu && !sample} graniteBusy={graniteBusy} uploads={uploadsOn} log={log}
        unavailable={sample || doc.cuts.browser ? [] : ["browser"]}
        reading={reading} wantGranite={wantGranite} graniteOn={graniteOn} onWantGranite={toggleGranite} settings={settings} status={status} graniteOffer={graniteOffer} sample={sample}
        onReading={switchReading} onSettings={change} onUpload={setStaged} staged={staged} onProcess={process} onClear={() => setStaged(null)} onGranite={() => askGpu(() => readGranite())} onBack={backToSample}
      />
      {sample && <NotebookPrepared c={c} questions={questions} onAsk={ask} />}
      <NotebookUpload
        c={c} locale={locale}
        title={sample ? c.report : doc.name} source={sample ? source : undefined}
        pages={sample ? reportPages.length : doc.pages}
        chunks={shownChunks}
        readings={sample ? ["browser", "docling"] : graniteNote ? ["browser"] : ["browser", "granite"]}
        graniteNote={graniteNote} gpuTip={intelGpu && !sample} graniteBusy={graniteBusy} uploads={uploadsOn} log={log}
        unavailable={sample || doc.cuts.browser ? [] : ["browser"]}
        reading={reading} wantGranite={wantGranite} graniteOn={graniteOn} onWantGranite={toggleGranite} settings={settings} status={status} graniteOffer={graniteOffer} sample={sample}
        onReading={switchReading} onSettings={change} onUpload={setStaged} staged={staged} onProcess={process} onClear={() => setStaged(null)} onGranite={() => askGpu(() => readGranite())} onBack={backToSample}
      />
      <NotebookChat
        c={c} locale={locale} turns={turns} step={step} lastState={lastState}
        ownKey={ownKey} onOwnKey={setOwnKey} modelReady={modelReady} onAsk={ask}
      />
    </div>
  );
}