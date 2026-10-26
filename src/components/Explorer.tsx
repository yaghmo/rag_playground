"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { answers, compare, found, foundFor, keyOf, latest, loadQuestion, unusedSwitches, DEFAULT } from "@/lib/explorer/grid";
import type { Grid, QuestionFile, Setting } from "@/lib/explorer/types";
import type { ExplorerLabels } from "@/lib/explorer.content";
import type { Locale } from "@/lib/i18n/t";
import s from "./Explorer.module.css";

const fill = (text: string, v: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

const VALUES: { [K in keyof Setting]: Setting[K][] } = {
  size: [128, 256, 512], name: ["on", "off"], embedder: ["small", "base"], plan: ["off", "on"],
  search: ["keyword", "meaning", "hybrid"], reorder: ["none", "type", "rerank", "type+rerank"], passages: [1, 2, 3, 5], thinking: ["off", "on"],
};
const DIMS = { small: 384, base: 768 };
const COLUMNS = 10; // the dots: 10 across at every width, so the arrow keys move the same way everywhere

/** The pipeline in order; each stage holds the switches that change it. */
const STAGES: { id: keyof ExplorerLabels["stages"]; switches: (keyof Setting)[] }[] = [
  { id: "read", switches: [] }, { id: "cut", switches: ["size", "name"] }, { id: "embed", switches: ["embedder"] },
  { id: "store", switches: [] }, { id: "plan", switches: ["plan"] }, { id: "search", switches: ["search"] },
  { id: "reorder", switches: ["reorder"] }, { id: "send", switches: ["passages"] }, { id: "answer", switches: ["thinking"] },
];
const stageOf = (k: keyof Setting) => STAGES.findIndex((st) => st.switches.includes(k));

type Loaded = { status: "loading" } | { status: "failed" } | { status: "ready"; q: QuestionFile };

interface Props { locale: Locale; grid: Grid; labels: ExplorerLabels; initialQuestion: QuestionFile }

/** Lesson 9: every switch of the course; each setting shows the counts the runs measured, and any one question. */
export function Explorer({ locale, grid, labels: c, initialQuestion }: Props) {
  const reduced = useReducedMotion();
  const [setting, setSetting] = useState<Setting>(DEFAULT);
  const [before, setBefore] = useState<Setting | null>(null);
  const [pulse, setPulse] = useState({ from: 0, n: 0 });
  const [picked, setPicked] = useState(0);
  const [loaded, setLoaded] = useState<Loaded>({ status: "ready", q: initialQuestion });
  const wrap = useMemo(() => latest<QuestionFile>(), []);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const pages = found(grid, setting);
  const ans = answers(grid, setting);
  const run = ans.measured ? grid.answers.find((a) => a.setting.key === keyOf(setting) && a.setting.passages === setting.passages && a.setting.thinking === setting.thinking) : undefined;
  const unused = unusedSwitches(setting);
  const option = <K extends keyof Setting>(k: K, v: Setting[K]) => (c.options[k] as Record<string, string>)[String(v)];
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  const number = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);

  function change<K extends keyof Setting>(k: K, v: Setting[K]) {
    if (setting[k] === v) return;
    setBefore(setting);
    setSetting({ ...setting, [k]: v });
    setPulse((p) => ({ from: stageOf(k), n: p.n + 1 }));
  }

  function applyNearest() {
    if (ans.measured) return;
    setBefore(setting);
    setSetting(ans.nearest);
    const first = (Object.keys(setting) as (keyof Setting)[]).filter((k) => setting[k] !== ans.nearest[k]).map(stageOf);
    setPulse((p) => ({ from: Math.min(...first), n: p.n + 1 }));
  }

  // focus follows only the arrow keys on the dots; Previous/Next keep focus (and the scroll) where they are
  async function pick(i: number, focus = false) {
    const n = Math.max(0, Math.min(grid.questions.length - 1, i));
    setPicked(n);
    if (focus) dotRefs.current[n]?.focus();
    setLoaded({ status: "loading" });
    try {
      const q = await wrap(loadQuestion(grid.questions[n], window.fetch.bind(window)));
      if (q !== "stale") setLoaded({ status: "ready", q });
    } catch {
      setLoaded({ status: "failed" });
    }
  }

  function onDotKey(e: React.KeyboardEvent, i: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS, Home: -i, End: grid.questions.length - 1 - i }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    pick(i + step, true);
  }

  const delta = (now: number, then: number | null) => {
    if (then === null) return null;
    const how = compare(then, now);
    return how === "same" ? c.change.same : fill(c.change[how], { d: Math.abs(now - then) });
  };
  const pagesBefore = before ? found(grid, before) : null;
  // a change in right answers is shown only between two measured settings
  const answersBefore = before && answers(grid, before).measured ? answers(grid, before).right : null;
  const colon = locale === "fr" ? " : " : ": ";
  const nearestList = ans.measured ? "" : (Object.keys(setting) as (keyof Setting)[])
    .filter((k) => setting[k] !== ans.nearest[k])
    .map((k) => `${c.switches[k]}${colon}${option(k, ans.nearest[k])}`)
    .join(locale === "fr" ? " ; " : "; ");
  const chunks = grid.chunks[`${setting.size}|${setting.name}|${setting.embedder}`] ?? 0;

  return (
    <div className={`${s.explorer} wide`}>
      <p className="visually-hidden" role="status" aria-live="polite">
        {`${c.pageFound}${colon}${pages} ${c.of}. ${c.rightAnswer}${colon}${ans.measured ? `${ans.right} ${c.of}` : c.notMeasuredValue}.`}
      </p>

      <div className={s.top}>
      <div className={s.summary} aria-hidden="true">
        <span><b className="num">{pages}</b> {c.of} · {c.pageFound}</span>
        <span>{ans.measured ? <><b className="num">{ans.right}</b> {c.of}</> : c.notMeasuredValue} · {c.rightAnswer}</span>
      </div>

      <ol className={s.stages}>
        {STAGES.map((st, i) => {
          const label = c.stages[st.id];
          const note = st.id === "store"
            ? fill(label.note, { n: number(chunks), mb: number((chunks * DIMS[setting.embedder] * 4) / 1e6) })
            : label.note;
          return (
            <li key={st.id} className={s.stage}>
              {pulse.n > 0 && i >= pulse.from && !reduced && (
                <span key={pulse.n} className={s.flash} style={{ animationDelay: `${(i - pulse.from) * 60}ms` }} aria-hidden="true" />
              )}
              <div className={s.stageHead}>
                <h3 className={s.stageName}>{label.name}</h3>
                <p className={s.stageNote}>{note}</p>
              </div>
              {st.switches.map((k) => (
                <fieldset key={k} className={s.switch}>
                  <legend className={st.switches.length > 1 ? s.legend : "visually-hidden"}>{c.switches[k]}</legend>
                  <div className={s.options}>
                    {(VALUES[k] as Setting[typeof k][]).map((v) => (
                      <label key={String(v)} className={s.option}>
                        <input type="radio" name={`explorer-${k}`} value={String(v)} checked={setting[k] === v}
                          onChange={() => change(k, v)} />
                        <span>{option(k, v)}</span>
                      </label>
                    ))}
                  </div>
                  {unused.includes(k) && <p className={s.unused}>{c.unused[k as "embedder" | "reorder"]}</p>}
                </fieldset>
              ))}
            </li>
          );
        })}
      </ol>

      <section className={s.results} aria-label={c.dotsLabel}>
        <div className={s.figures}>
          <div className={s.figure}>
            <p className={s.value}><Count value={pages} reduced={!!reduced} /> <span className={s.of}>{c.of}</span></p>
            <p className={s.figureLabel}>{c.pageFound}</p>
            {delta(pages, pagesBefore) && <p className={s.delta}>{delta(pages, pagesBefore)}</p>}
          </div>
          <div className={s.figure}>
            {ans.measured
              ? <p className={s.value}><Count value={ans.right} reduced={!!reduced} /> <span className={s.of}>{c.of}</span></p>
              : <p className={`${s.value} ${s.unmeasured}`}>{c.notMeasuredValue}</p>}
            <p className={s.figureLabel}>{c.rightAnswer}</p>
            {ans.measured && run && <p className={s.delta}>{fill(c.measuredRun, { run: date(run.run) })}</p>}
            {!ans.measured && (
              <p className={s.delta}>
                {fill(c.notMeasured, { list: nearestList, n: ans.right })}{" "}
                <button type="button" className={s.link} onClick={applyNearest}>{c.useNearest}</button>
              </p>
            )}
            {ans.measured && delta(ans.right, answersBefore) && <p className={s.delta}>{delta(ans.right, answersBefore)}</p>}
          </div>
        </div>

        <div className={s.dots} role="radiogroup" aria-label={c.dotsLabel}>
          {grid.questions.map((id, i) => {
            const rank = foundFor(grid, setting, i);
            const right = ans.measured && run ? run.right[i] === "1" : false;
            return (
              <button key={id} type="button" role="radio" aria-checked={picked === i} tabIndex={picked === i ? 0 : -1}
                ref={(el) => { dotRefs.current[i] = el; }}
                className={s.dot} data-found={rank > 0 || undefined} data-right={right || undefined}
                style={{ "--i": i } as React.CSSProperties}
                aria-label={`${fill(c.dotName, { n: i + 1 })}: ${rank > 0 ? c.legend.found : c.legend.missed}${right ? `, ${c.legend.right}` : ""}`}
                onClick={() => pick(i)} onKeyDown={(e) => onDotKey(e, i)}>
                <span className={s.fill} /><span className={s.core} />
              </button>
            );
          })}
        </div>
        <p className={s.caption}>{c.dotsCaption}</p>
      </section>
      </div>

      <QuestionPanel loaded={loaded} grid={grid} setting={setting} index={picked} labels={c} date={date}
        onPrev={() => pick(picked - 1)} onNext={() => pick(picked + 1)} />
    </div>
  );
}

/** A figure that runs from its last value to the new one; the server HTML and reduced motion show the value as it is. */
function Count({ value, reduced }: { value: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useEffect(() => {
    const el = ref.current;
    const from = last.current;
    last.current = value;
    if (!el || reduced || from === value) return;
    const a = animate(from, value, { duration: 0.45, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = String(Math.round(v)); } });
    return () => a.stop();
  }, [value, reduced]);
  return <span ref={ref} className="num">{value}</span>;
}

function QuestionPanel({ loaded, grid, setting, index, labels: c, date, onPrev, onNext }: {
  loaded: Loaded; grid: Grid; setting: Setting; index: number; labels: ExplorerLabels; date: (iso: string) => string;
  onPrev: () => void; onNext: () => void;
}) {
  const q = c.question;
  const key = keyOf(setting);
  const nav = (
    <div className={s.nav}>
      <button type="button" onClick={onPrev} disabled={index === 0}>{q.prev}</button>
      <span className="num">{index + 1} / {grid.questions.length}</span>
      <button type="button" onClick={onNext} disabled={index === grid.questions.length - 1}>{q.next}</button>
    </div>
  );
  if (loaded.status !== "ready") {
    return <section className={s.question} aria-busy={loaded.status === "loading"}><h3>{q.title}</h3>{nav}<p>{loaded.status === "loading" ? q.loading : q.failed}</p></section>;
  }
  const f = loaded.q;
  const rank = foundFor(grid, setting, index);
  const sent = (f.passages[key] ?? []).slice(0, setting.passages);
  const cut = `${setting.size}|${setting.name}`;
  const isEvidence = (pid: string) => f.evidence.includes(pid.split("#").slice(0, 2).join("#"));
  const report = (pid: string) => pid.split("#")[0].replaceAll("_", " ");
  const page = (pid: string) => pid.split("#")[1];
  const saved = f.answers.find((a) => a.setting.key === key && a.setting.passages === setting.passages && a.setting.thinking === setting.thinking);

  return (
    <section className={s.question} aria-labelledby="explorer-question">
      <div className={s.questionHead}>
        <h3 id="explorer-question">{q.title}</h3>
        {nav}
      </div>
      <p className={s.asked} lang="en">{f.question}</p>
      <dl className={s.facts}>
        <div><dt>{q.reference}</dt><dd lang="en">{f.reference}</dd></div>
        <div><dt>{q.rightPage}</dt><dd>{f.evidence.map((e) => `${report(e)}, ${fill(q.page, { n: page(e) })}`).join(" · ")}</dd></div>
        <div><dt>{c.pageFound}</dt><dd className={rank ? s.yes : undefined}>{rank ? fill(q.sentAt, { r: rank }) : q.notSent}</dd></div>
      </dl>
      <h4 className={s.subhead}>{q.passages}</h4>
      <ol className={s.passages}>
        {sent.map((pid) => (
          <li key={pid} className={isEvidence(pid) ? s.evidence : undefined}>
            <p className={s.source}>{report(pid)}, {fill(q.page, { n: page(pid) })}</p>
            <p className={s.snippet} lang="en">{f.snippets[`${cut}::${pid}`]}</p>
          </li>
        ))}
      </ol>
      <h4 className={s.subhead}>{q.saved}</h4>
      {saved ? (
        <div className={s.answer}>
          <p className={saved.right ? s.right : s.wrong}>{saved.right ? q.right : q.wrong} · {date(saved.run)}</p>
          <p lang="en">{saved.answer}</p>
        </div>
      ) : <p className={s.noSaved}>{q.noSaved}</p>}
    </section>
  );
}
