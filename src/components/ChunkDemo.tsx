"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { runChunk, type ChunkResponse } from "@/lib/chunk";
import type { Reason } from "@/lib/demo";
import type { Locale } from "@/lib/i18n/t";
import example from "@/lib/chunks-example.json";
import f from "./EmbedDemo.module.css";
import s from "./ChunkDemo.module.css";

export interface ChunkDemoLabels {
  inputLabel: string; run: string; running: string; statusExample: string; statusLive: string; notStored: string;
  tokens: string; passage: string; passages: string; reasons: Record<Reason, string>;
}

const SIZES: [number, number] = [128, 512];
const saved = example as ChunkResponse & { text: string };

export function ChunkDemo({ labels, locale }: { labels: ChunkDemoLabels; locale: Locale }) {
  const [text, setText] = useState(saved.text);
  const [data, setData] = useState<ChunkResponse>(saved);
  const [status, setStatus] = useState(labels.statusExample);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  // passages rise in on each run; the first render shows them in place, script or not
  const [run, setRun] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(labels.running);
    const result = await runChunk(text, SIZES, { fetch: window.fetch.bind(window) });
    setData(result.kind === "live" ? result.data : saved);
    setStatus(result.kind === "live" ? labels.statusLive : labels.reasons[result.reason]);
    setLive(result.kind === "live");
    setRun((r) => r + 1);
    setBusy(false);
  }

  return (
    <div className={`${f.demo} wide`} aria-busy={busy} data-ui>
      <form onSubmit={submit}>
        <label htmlFor="chunk-text" className={f.label}>{labels.inputLabel}</label>
        <textarea id="chunk-text" className={s.text} rows={7} maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} />
        <div className={s.actions}>
          <motion.button type="submit" disabled={busy} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>{labels.run}</motion.button>
          <p className={f.notice}>{labels.notStored}</p>
        </div>
      </form>

      <p className={`${f.status} ${live ? f.live : ""}`} role="status" aria-live="polite">{status}</p>

      <div className={s.sides}>
        {data.sizes.map((size) => (
          <section key={size.tokens} className={s.side} aria-label={`${size.tokens} ${labels.tokens}`}>
            <p className={s.big}>{size.tokens} {labels.tokens}</p>
            <p className={`${s.count} num`}>{size.chunks.length.toLocaleString(locale)} {size.chunks.length === 1 ? labels.passage : labels.passages}</p>
            <ol className={s.chunks}>
              {size.chunks.map((c, i) => (
                <motion.li
                  key={`${run}-${i}`}
                  initial={run ? { opacity: 0, y: 12 } : false}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: Math.min(i, 8) * 0.06, ease: [0.16, 1, 0.3, 1] } }}
                >
                  {c}
                </motion.li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
