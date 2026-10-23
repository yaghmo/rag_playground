"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { pages, type AnswerRow } from "@/lib/home.content";
import s from "./FourAnswers.module.css";

export interface FourAnswersLabels {
  right: string; wrong: string; scoreOf: string; lessonLink: string; soon: string; group: string;
}

const ease = [0.16, 1, 0.3, 1] as const;

/** Four pipelines, one question: pick a row, the figure shows the report line behind that answer. */
export function FourAnswers({ rows, lessons, labels }: {
  rows: AnswerRow[]; lessons: Record<string, { title: string; href?: string }>; labels: FourAnswersLabels;
}) {
  // the wrong answer from the right report is the most telling one, so it opens first
  const [pick, setPick] = useState(1);
  const row = rows[pick];
  const page = pages[row.page];

  return (
    <div className={s.grid} role="group" aria-label={labels.group}>
        {rows.map((r, i) => (
          <button key={r.setting} type="button" className={s.row} style={{ order: 2 * i }} aria-pressed={i === pick} onClick={() => setPick(i)}>
            <span className={s.setting}>{r.setting}</span>
            <span className={s.how}>{r.how}</span>
            <span className={s.answer}>
              <span>{r.answer}</span>
              <span className={r.right ? s.right : s.wrong}>{r.right ? labels.right : labels.wrong}</span>
            </span>
            <span className={s.score}>
              <span className={s.track} aria-hidden="true">
                <motion.span className={s.fill} style={{ width: `${(100 * r.score) / 150}%`, originX: 0 }}
                  initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.8 }}
                  transition={{ duration: 0.9, ease, delay: 0.08 * i }} />
              </span>
              <span className="num"><strong>{r.score}</strong> {labels.scoreOf}</span>
            </span>
          </button>
        ))}

      {/* on phones the page sits right under the picked row; on desktop it holds the right column */}
      <figure className={s.figure} style={{ order: 2 * pick + 1 }} aria-live="polite">
        <div className={s.page} style={{ aspectRatio: `${page.width} / ${page.height}` }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={row.page} className={s.layer} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease }}>
              <Image src={page.src} alt="" width={page.width} height={page.height} sizes="(min-width: 64rem) 40vw, 92vw" />
            </motion.div>
          </AnimatePresence>
          <motion.span className={s.band} aria-hidden="true" initial={false}
            animate={{ top: `${100 * page.top}%`, height: `${100 * page.height_}%` }} transition={{ duration: 0.45, ease }} />
        </div>
        <figcaption>
          <span className={s.line} lang="en">{row.line.split(/\s{3}/).map((part) => <span key={part}>{part}</span>)}</span>
          <span className={s.caption}>{row.caption}</span>
          <span className={s.lesson}>{labels.lessonLink} {lessons[row.lesson].href ? <a href={lessons[row.lesson].href}>{lessons[row.lesson].title}</a> : <>{lessons[row.lesson].title} <em>{labels.soon}</em></>}</span>
        </figcaption>
      </figure>
    </div>
  );
}

