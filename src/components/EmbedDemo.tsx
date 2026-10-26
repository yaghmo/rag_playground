"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { barStyle, formatBytes, runEmbed, shown, type EmbedResponse, type Reason } from "@/lib/embed";
import type { Locale } from "@/lib/i18n/t";
import example from "@/lib/embed-example.json";
import s from "./EmbedDemo.module.css";

export interface EmbedDemoLabels {
  inputLabel: string; run: string; running: string; ownKey: string; ownKeyHint: string;
  statusExample: string; statusLive: string; statusOwn: string;
  numbers: string; perPassage: string; firstNumbers: string; freeTier: string;
  reasons: Record<Reason, string>;
}

const saved = example as EmbedResponse & { text: string };
const full = saved.sizes[saved.sizes.length - 1].dims;

export function EmbedDemo({ labels, locale }: { labels: EmbedDemoLabels; locale: Locale }) {
  const three = { minimumFractionDigits: 3, maximumFractionDigits: 3 };
  const [text, setText] = useState(saved.text);
  const [ownKey, setOwnKey] = useState("");
  const [data, setData] = useState<EmbedResponse>(saved);
  const [status, setStatus] = useState(labels.statusExample);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  // bars grow from nothing on each run; the first render shows them at full size, script or not
  const [run, setRun] = useState(0);
  const grow = run ? { scaleX: 0 } : false;
  const growTo = { scaleX: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(labels.running);
    const result = await runEmbed(text, { fetch: window.fetch.bind(window), ownKey });
    setData(shown(result, saved));
    if (result.kind === "live") {
      setStatus(result.data.source === "own" ? labels.statusOwn : labels.statusLive);
      setLive(true);
    } else {
      setStatus(labels.reasons[result.reason]);
      setLive(false);
    }
    setRun((r) => r + 1);
    setBusy(false);
  }

  return (
    <div className={`${s.demo} wide`} aria-busy={busy} data-ui>
      <form onSubmit={submit}>
        <label htmlFor="embed-text" className={s.label}>{labels.inputLabel}</label>
        <div className={s.row}>
          <input id="embed-text" type="text" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <motion.button type="submit" disabled={busy} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
            {labels.run}
          </motion.button>
        </div>
        <details className={s.own}>
          <summary>{labels.ownKey}</summary>
          <label htmlFor="embed-key" className="visually-hidden">{labels.ownKey}</label>
          <input id="embed-key" type="password" autoComplete="new-password" spellCheck={false} placeholder="AIza..." value={ownKey} onChange={(e) => setOwnKey(e.target.value)} />
          <p className={s.hint}>{labels.ownKeyHint}</p>
        </details>
        <p className={s.notice}>{labels.freeTier}</p>
      </form>

      <p className={`${s.status} ${live ? s.live : ""}`} role="status" aria-live="polite">{status}</p>

      <div className={s.sizes}>
        {data.sizes.map((size) => (
          <div key={size.dims} className={s.size}>
            <p className={s.big}>{size.dims.toLocaleString(locale)} {labels.numbers}</p>
            <p className={`${s.per} num`}>{formatBytes(size.bytes, locale)} {labels.perPassage}</p>
            <div className={s.length} aria-hidden="true">
              <motion.span key={run} style={{ width: `${(100 * size.dims) / full}%`, originX: 0 }} initial={grow} animate={growTo} />
            </div>
            <ol className={`${s.head} num`} aria-label={labels.firstNumbers}>
              {size.head.map((v, j) => (
                <li key={j}>
                  <span className={s.bar} style={styleOf(barStyle(v))}>
                    <motion.span key={run} className={s.fill} style={{ originX: v < 0 ? 1 : 0 }} initial={grow} animate={growTo} />
                  </span>
                  <span className={s.v}>{v.toLocaleString(locale, three)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}

/** "--l:50%;--w:25%" to a React style object. */
function styleOf(css: string): React.CSSProperties {
  return Object.fromEntries(css.split(";").map((p) => p.split(":"))) as React.CSSProperties;
}
