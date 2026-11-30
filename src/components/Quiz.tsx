"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { Question } from "@/lib/quiz.content";
import { tier } from "@/lib/quiz";
import { count } from "@/lib/count";
import s from "./Quiz.module.css";

export interface QuizCopy {
  questions: Question[];
  questionOf: string[]; // "Question n of N", one per question
  right: string; wrong: string; next: string; seeScore: string; again: string; missed: string; startLessons: string;
  scores: string[]; // "n out of N", indexed by n
  tiers: { low: string; mid: string; highRejection: string; highTurn: string };
  lessonTitles: Record<string, string>;
  hrefs: Record<string, string>;
}

/** Types `text` out one slice at a time, like the answers stream in. Reduced motion shows it whole. */
function useStream(text: string, run: boolean, onDone?: () => void): string {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!run) return;
    if (reduced) { setN(text.length); done.current?.(); return; }
    setN(0);
    let i = 0;
    const id = setInterval(() => {
      i = Math.min(text.length, i + 2);
      setN(i);
      if (i >= text.length) { clearInterval(id); done.current?.(); }
    }, 28);
    return () => clearInterval(id);
  }, [text, run, reduced]);
  return run ? text.slice(0, n) : "";
}

function Result({ c, right, missedIdx }: { c: QuizCopy; right: number; missedIdx: number[] }) {
  const total = c.questions.length;
  const level = tier(right, total);
  const [turn, setTurn] = useState(false);
  const rejection = useStream(c.tiers.highRejection, level === "high", () => setTimeout(() => setTurn(true), 900));
  const verdict = useStream(c.tiers.highTurn, level === "high" && turn);
  const missed = Array.from(new Set(c.questions.filter((_, i) => missedIdx.includes(i)).map((q) => q.lesson)));
  return (
    <>
      <p className={s.score}>{c.scores[right]}</p>
      {level === "high" ? (
        <p className={`${s.verdict} ${s.streaming}`} aria-live="polite">
          {rejection}{verdict && <> <strong>{verdict}</strong></>}
        </p>
      ) : (
        <p className={s.verdict}>{c.tiers[level]}</p>
      )}
      {level === "low" && <p><Link href={c.hrefs[c.questions[0].lesson]}>{c.startLessons}</Link></p>}
      {level !== "high" && missed.length > 0 && level !== "low" && (
        <>
          <p className={s.missed}>{c.missed}</p>
          <ul className={s.links}>{missed.map((l) => <li key={l}><Link href={c.hrefs[l]}>{c.lessonTitles[l]}</Link></li>)}</ul>
        </>
      )}
    </>
  );
}

const identity = (n: number) => Array.from({ length: n }, (_, k) => k);
function shuffled(n: number): number[] {
  const a = identity(n);
  for (let k = n - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
  return a;
}

export function Quiz({ c }: { c: QuizCopy }) {
  // option order per question: in the page's HTML as written, shuffled once the script runs and on every restart
  const [order, setOrder] = useState<number[][] | null>(null);
  const reshuffle = () => setOrder(c.questions.map((x) => shuffled(x.options.length)));
  useEffect(reshuffle, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [missedIdx, setMissed] = useState<number[]>([]);
  const [right, setRight] = useState(0);
  const [finished, setFinished] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const q = c.questions[i];
  const last = i === c.questions.length - 1;

  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.answer) setRight((r) => r + 1); else setMissed((m) => [...m, i]);
  };
  const advance = () => {
    if (last) { setFinished(true); count(`quiz-${tier(right, c.questions.length)}`); return; }
    setI(i + 1); setPicked(null);
    requestAnimationFrame(() => head.current?.focus());
  };
  const restart = () => { reshuffle(); setMissed([]); setRight(0); setI(0); setPicked(null); setFinished(false); };

  if (finished) {
    return (
      <div className={s.quiz}>
        <Result c={c} right={right} missedIdx={missedIdx} />
        <button type="button" className={s.btn} onClick={restart}>{c.again}</button>
      </div>
    );
  }
  return (
    <div className={s.quiz}>
      <p className={s.count}>{c.questionOf[i]}</p>
      <h3 ref={head} tabIndex={-1} className={s.q}>{q.q}</h3>
      <ul className={s.options} style={order ? undefined : { visibility: "hidden" }}>
        {(order?.[i] ?? identity(q.options.length)).map((k) => {
          const o = q.options[k];
          const state = picked === null ? "" : k === q.answer ? s.good : k === picked ? s.bad : s.dim;
          return (
            <li key={k}>
              <button type="button" className={`${s.option} ${state}`} aria-disabled={picked !== null} onClick={() => pick(k)}>{o}</button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {picked !== null && (
          <p className={s.why}><strong>{picked === q.answer ? c.right : c.wrong}</strong> {q.why}</p>
        )}
      </div>
      {picked !== null && <button type="button" className={s.btn} onClick={advance}>{last ? c.seeScore : c.next}</button>}
    </div>
  );
}
