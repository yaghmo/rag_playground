"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { fill, settingLine } from "@/lib/notebook.content";
import type { Locale } from "@/lib/i18n/t";
import { parseCitations, type LiveState } from "@/lib/playground/notebook";
import { answerFacts, answerHighlight, segments } from "@/lib/playground/span";
import { PassageView } from "./PassageView";
import { type Ask, type Copy, type Prepared, type Shown, type Turn } from "./Notebook";
import f from "./EmbedDemo.module.css";
import s from "./Notebook.module.css";

interface Props {
  c: Copy; locale: Locale; turns: Turn[]; step: string; lastState?: LiveState;
  ownKey: string; onOwnKey: (k: string) => void; modelReady: boolean; onAsk: (q: Ask) => void;
}

/** The passages an answer was given, each opening in place: by its own button or by a citation in the answer. */
function Passages({ c, locale, passages, id, open, toggle, english, file, answer }: {
  answer?: string; c: Copy; locale: Locale; passages: Shown[]; id: string; open: Set<number>; toggle: (n: number) => void; english: boolean; file?: File;
}) {
  return (
    <ol className={s.sent}>
      {passages.map((p, i) => {
        const n = i + 1;
        const runs = segments(p.text, answer ? answerHighlight(p.text, answer, n) : null);
        return (
          <li key={n}>
            <button type="button" className={s.passageButton} aria-expanded={open.has(n)} aria-controls={`${id}-${n}`} onClick={() => toggle(n)}>
              <span className={s.cn}>[{n}]</span> <span className="num">{fill(c.turn.rank, { p: p.page, r: p.rank, t: p.tokens.toLocaleString(locale) })}</span>
            </button>
            <div id={`${id}-${n}`} hidden={!open.has(n)} className={`${s.passageText} ${s.opened}`} lang={english ? "en" : undefined}>
              {runs.map((r, k) => r.kind === "plain" ? r.text : <mark key={k} className={r.kind === "fact" ? s.hlFact : s.hlWord}>{r.text}</mark>)}
              {file && open.has(n) && <PassageView file={file} page={p.page} text={p.text} alt={fill(c.turn.pageImage, { p: p.page })} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** An answer with its citations as buttons; a number outside the passages sent stays text. Text nodes only, never markup. */
function Answer({ c, locale, text, passages, id, english, file, settled = true, children }: {
  settled?: boolean; c: Copy; locale: Locale; text: string; passages: Shown[]; id: string; english: boolean; file?: File; children?: React.ReactNode;
}) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (n: number) => setOpen((o) => { const next = new Set(o); if (!next.delete(n)) next.add(n); return next; });
  return (
    <div>
      <p className={s.answer} lang={english ? "en" : undefined}>
        {parseCitations(text, passages.length).map((piece, i) => piece.cite === undefined ? segments(piece.text, answerFacts(piece.text, settled)).map((r, k) => r.kind === "fact" ? <mark key={k} className={s.hlAnswer}>{r.text}</mark> : r.text) : (
          <button key={i} type="button" className={s.cite} aria-expanded={open.has(piece.cite)} aria-controls={`${id}-${piece.cite}`} onClick={() => toggle(piece.cite!)}>
            {piece.text}
          </button>
        ))}
      </p>
      {children}
      <p className={s.label}>{c.turn.sent}</p>
      <Passages c={c} locale={locale} passages={passages} id={id} open={open} toggle={toggle} english={english} file={file} answer={text} />
    </div>
  );
}

function FoundOnly({ c, locale, passages, id, english, lead, file }: { c: Copy; locale: Locale; passages: Shown[]; id: string; english: boolean; lead: string; file?: File }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (n: number) => setOpen((o) => { const next = new Set(o); if (!next.delete(n)) next.add(n); return next; });
  return (
    <div>
      <p className={s.label}>{lead}</p>
      <Passages c={c} locale={locale} passages={passages} id={id} open={open} toggle={toggle} english={english} file={file} />
    </div>
  );
}

function TurnView({ c, locale, t }: { c: Copy; locale: Locale; t: Turn }) {
  const q = t.ask.prepared;
  const english = t.english; // the AMD report is in English; an upload's language is unknown
  const date = q && new Date(`${q.saved.date}T12:00:00Z`).toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" });
  return (
    <motion.li className={s.turn} aria-busy={t.busy && !t.answer} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
      <p className={s.question}><span className={s.you}>{c.turn.you}</span> <span lang={q ? "en" : undefined}>{t.ask.text}</span></p>
      <p className={s.small}>{settingLine(c, t.settings)}</p>
      {t.queries && (
        <div className={s.queries}>
          <p className={s.label}>{c.turn.searchedFor}</p>
          <ul lang="en">{t.queries.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
      {t.planFailed && <p className={s.small}>{c.turn.planFailed}</p>}
      {t.savedVector && <p className={s.small}>{c.turn.savedVector}</p>}
      {t.error && <p className={s.problem}>{t.error}</p>}

      {t.answer && t.passages && (
        <Answer c={c} locale={locale} text={t.answer.text} passages={t.passages} id={`nb-t${t.id}`} english={english} file={t.file} settled={!t.busy}>
          {t.answer.model && <p className={s.small}>{fill(c.turn.answeredBy, { model: t.answer.model })}</p>}
        </Answer>
      )}

      {/* no live answer: a prepared question shows its saved one, labelled with its own setting, the reference beside it */}
      {!t.busy && !t.answer && q && (
        <div className={s.saved}>
          <p className={s.small}>{fill(c.turn.saved, { date: date ?? "", setting: settingLine(c, q.saved.setting), model: q.saved.model })}</p>
          <div className={s.savedGrid}>
            <Answer c={c} locale={locale} text={q.saved.answer} passages={q.savedPassages} id={`nb-t${t.id}-s`} english />
            <div className={s.reference}>
              <p className={s.label}>{c.turn.reference}</p>
              <p lang="en">{q.reference}</p>
            </div>
          </div>
        </div>
      )}
      {!t.busy && !t.answer && t.passages && (
        <FoundOnly c={c} locale={locale} passages={t.passages} id={`nb-t${t.id}-f`} english={english} file={t.file}
          lead={q ? fill(c.turn.found, { n: t.passages.length }) : c.turn.noAnswer} />
      )}
    </motion.li>
  );
}

/** The ready-made questions, one click each. */
export function NotebookPrepared({ c, questions, onAsk }: { c: Copy; questions: Prepared[]; onAsk: (q: Ask) => void }) {
  return (
    <div role="group" aria-labelledby="nb-prepared">
      <p id="nb-prepared" className={s.label}>{c.ask.prepared}</p>
      <ul className={s.prepared}>
        {questions.map((q) => (
          <li key={q.id}>
            <motion.button type="button" lang="en" whileTap={{ scale: 0.98 }} onClick={() => onAsk({ text: q.question, prepared: q })}>
              {q.question}
            </motion.button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NotebookChat({ c, locale, turns, step, lastState, ownKey, onOwnKey, modelReady, onAsk }: Props) {
  const [text, setText] = useState("");
  const own = useRef<HTMLDetailsElement>(null);
  // the site's keys have ended: the own-key field opens by itself
  useEffect(() => { if (lastState === "window" && own.current) own.current.open = true; }, [lastState]);
  const busy = turns.some((t) => t.busy);
  const sentence = busy ? step : lastState && lastState !== "ok" ? c.states[lastState] : "";

  return (
    <section className={s.chat} aria-label={c.notebookTitle}>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAsk({ text: text.trim() }); setText(""); } }}>
        <label htmlFor="nb-question" className={f.label}>{c.ask.label}</label>
        <div className={f.row}>
          <input id="nb-question" className={s.input} type="text" maxLength={500} value={text} autoComplete="off"
            onChange={(e) => setText(e.target.value)} aria-describedby="nb-notice" />
          <motion.button type="submit" className={s.primary} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>{c.ask.button}</motion.button>
        </div>
        <div id="nb-notice" className={s.small}>
          <p>{c.ask.freeTier}</p>
          {!modelReady && <p>{c.embedder.download}</p>}
        </div>
        <details ref={own} className={`${f.own} ${s.own}`}>
          <summary>{c.ask.ownKey}</summary>
          <label htmlFor="nb-key" className="visually-hidden">{c.ask.ownKey}</label>
          <input id="nb-key" className={s.input} type="password" autoComplete="new-password" spellCheck={false} placeholder="AIza..."
            value={ownKey} onChange={(e) => onOwnKey(e.target.value)} />
          <p className={f.hint}>{c.ask.ownKeyHint}</p>
        </details>
      </form>

      <p className={s.status} role="status" aria-live="polite">{sentence}</p>

      <ol className={s.turns}>
        {turns.map((t) => <TurnView key={t.id} c={c} locale={locale} t={t} />)}
      </ol>
    </section>
  );
}
