"use client";

import { motion } from "motion/react";
import { fill } from "@/lib/notebook.content";
import type { Locale } from "@/lib/i18n/t";
import type { Settings, Size } from "@/lib/playground/types";
import type { Chunk, Copy, Reading } from "./Notebook";
import type { LogLine } from "@/lib/playground/log";
import { RailFold } from "./RailFold";
import x from "./Explorer.module.css";
import s from "./Notebook.module.css";

interface Props {
  c: Copy; locale: Locale; title: string; source?: string; pages: number; chunks: Chunk[];
  readings: Reading[]; unavailable: Reading[]; reading: Reading; settings: Settings;
  status: string; graniteNote?: string; gpuTip?: boolean; wantGranite?: boolean; graniteOn?: boolean; staged: File | null; onProcess: () => void; onClear: () => void; onWantGranite: (on: boolean) => void; graniteBusy?: boolean; uploads: boolean; log: LogLine[]; graniteOffer: "ask" | "scan" | null; sample: boolean;
  onReading: (r: Reading) => void; onSettings: (s: Settings) => void; onUpload: (f: File) => void;
  onGranite: () => void; onBack: () => void;
}

/** One switch: real radio buttons, so arrows move inside it and Tab moves on. */
function Options<T extends string | number>({ legend, name, value, options, onChange, disabled = [] }: {
  legend: string; name: string; value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: T[];
}) {
  return (
    <fieldset className={x.switch}>
      <legend className={x.legend}>{legend}</legend>
      <div className={x.options}>
        {options.map(([v, label]) => (
          <label key={String(v)} className={x.option}>
            <input type="radio" name={name} checked={v === value} disabled={disabled.includes(v)} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NotebookTuning(p: Props) {
  const { c, settings: st } = p;
  const n = (v: number) => v.toLocaleString(p.locale);
  const set = (patch: Partial<Settings>) => p.onSettings({ ...st, ...patch });
  const note = { browser: c.reading.browserNote, docling: c.reading.doclingNote, granite: c.granite.note }[p.reading];
  const counts = `${fill(c.pageCount, { n: n(p.pages) })}, ${fill(c.passageCount, { n: n(p.chunks.length) })}`;

  return (
    <RailFold
      className={s.sources} media="(min-width: 48rem)"
      summary={<><b>{c.sources}</b> <span className={s.summaryDoc}>{p.title}, {fill(c.passageCount, { n: n(p.chunks.length) })}</span></>}
    >
      <div className={s.tuningBody}>
        <div className={s.tuningDoc}>
          <h3 className={s.docTitle}>{p.title}</h3>
          <p className={`${s.counts} num`}>{counts}</p>
          {p.source && <p className={s.small}><a href={p.source} rel="noopener">{c.filing}</a></p>}
        </div>

        <div className={s.tuningReading}>
          <Options
            legend={c.reading.legend} name="nb-reading" value={p.reading} disabled={p.unavailable}
            options={p.readings.map((r) => [r, c.reading[r]])} onChange={p.onReading}
          />
          <p className={s.small}>{note}</p>
          {p.sample && p.reading !== "docling" && <p className={s.small}>{c.reading.sampleOnly}</p>} {/* Docling already says it is the offline pipeline: no word on Granite there */}
          {p.graniteNote && <p className={s.small}>{p.graniteNote}</p>}
          {p.gpuTip && (
            <details className={s.gpuTip}>
              <summary>{c.granite.gpuTip.title}</summary>
              <ol>{c.granite.gpuTip.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
            </details>
          )}
          {p.graniteBusy && <p className={s.small} role="status" aria-live="polite">{p.log[p.log.length - 1]?.text}</p>}
          {p.graniteOffer && (
            <motion.div className={s.offer} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              {p.graniteOffer === "scan" && <p>{c.granite.scanOffer}</p>}
              <p>{c.granite.note}</p>
              <p>{c.granite.download}</p>
              <button type="button" className={s.secondary} onClick={p.onGranite}>{c.granite.start}</button>
            </motion.div>
          )}
        </div>

        <Options
          legend={c.switches.size} name="nb-size" value={st.size} onChange={(size: Size) => set({ size })}
          options={([128, 256, 512] as Size[]).map((v) => [v, c.options.size[String(v) as "256"]])}
        />
        <Options
          legend={c.switches.search} name="nb-search" value={st.mode} onChange={(mode) => set({ mode })}
          options={(["keyword", "meaning", "hybrid"] as const).map((v) => [v, c.options.search[v]])}
        />
        <Options
          legend={c.switches.passages} name="nb-passages" value={st.passages} onChange={(passages) => set({ passages })}
          options={([1, 2, 3, 5] as const).map((v) => [v, String(v)])}
        />
        <Options
          legend={c.switches.plan} name="nb-plan" value={st.plan ? "on" : "off"} onChange={(v) => set({ plan: v === "on" })}
          options={(["on", "off"] as const).map((v) => [v, c.options.plan[v]])}
        />

        <details className={`${s.all} ${s.tuningAll}`}>
          <summary>{c.showAll}</summary>
          <ol className={s.allList} lang={p.sample ? "en" : undefined} tabIndex={0} aria-label={c.showAll}>
            {p.chunks.map((ch, i) => (
              <li key={i}>
                <p className={`${s.meta} num`} lang={p.locale}>{fill(c.passageMeta, { p: ch.page, t: n(ch.tokens) })}</p>
                <p className={s.passageText}>{ch.text}</p>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </RailFold>
  );
}

/** Upload your own file, what the site did with it, and where it stands. Sits beside the prepared questions. */
export function NotebookUpload(p: Props) {
  const { c } = p;
  return (
    <div className={s.uploadPanel}>
      <div className={s.upload}>
        {p.uploads ? <>
        <input id="nb-file" className="visually-hidden" type="file" accept="application/pdf,.pdf" aria-describedby="nb-file-hint"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) p.onUpload(f); }} />
        <label htmlFor="nb-file" className={s.secondary}>{c.file.upload}</label>
        <div id="nb-file-hint" className={s.small}>
          <p>{c.file.hint}</p>
          <p>{c.embedder.download}</p>
          {p.staged && (
            <div className={s.staged}>
              <p><b>{p.staged.name}</b>, {fill(c.file.size, { n: (p.staged.size / 1e6).toLocaleString(p.locale, { maximumFractionDigits: 1 }) })}. {c.file.notProcessed}</p>
              {p.graniteOn && (
                <label className={s.optIn}>
                  <input type="checkbox" checked={!!p.wantGranite} onChange={(e) => p.onWantGranite(e.target.checked)} />
                  <span>{c.granite.optIn}</span>
                </label>
              )}
              {p.wantGranite && <p>{c.granite.chosen}</p>}
              <div className={s.dialogActions}>
                <button type="button" className={s.primary} onClick={p.onProcess}>{c.file.process}</button>
                <button type="button" className={s.secondary} onClick={p.onClear}>{c.file.remove}</button>
              </div>
            </div>
          )}
          <p>{c.file.privacy} <a href={`/${p.locale}/privacy`}>{c.file.privacyLink}</a></p>
        </div>
        </> : <p className={s.small}>{c.file.off}</p>}
        {!p.sample && <button type="button" className={s.link} onClick={p.onBack}>{c.file.back}</button>}
      </div>

      {p.log.length > 0 && (p.log[p.log.length - 1].key === "ready" ? (
        <details className={s.log}>
          <summary>{p.log[p.log.length - 1].text}</summary>
          <ol aria-label={c.log.title}>{p.log.map((l, i) => <li key={i}>{l.text}</li>)}</ol>
        </details>
      ) : (
        <ol className={s.log} aria-label={c.log.title}>{p.log.map((l, i) => <li key={i}>{l.text}</li>)}</ol>
      ))}

      <p className={s.sourceStatus} role="status" aria-live="polite">{p.status}</p>
    </div>
  );
}
