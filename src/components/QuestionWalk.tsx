"use client";

import { useEffect, useRef, useState } from "react";
import { inView, useReducedMotion } from "motion/react";
import s from "./QuestionWalk.module.css";

const STEP_MS = 1600;

/**
 * One question walked through the pipeline. Every step is in the server HTML; when the list enters, a highlight
 * moves down it once, step by step. Pointing at or focusing a step moves the highlight there and stops the walk.
 */
export function QuestionWalk({ steps, code, label }: { steps: { title: string; text: string }[]; code: (string | null)[]; label: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState<number | null>(null);
  const stopped = useRef(false);

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = inView(root, () => {
      if (stopped.current) return;
      let i = 0;
      setCurrent(0);
      timer = setInterval(() => {
        i += 1;
        if (stopped.current || i >= steps.length) return clearInterval(timer);
        setCurrent(i);
      }, STEP_MS);
    }, { amount: 0.4 });
    return () => { stop(); clearInterval(timer); };
  }, [reduced, steps.length]);

  const pick = (i: number) => { stopped.current = true; setCurrent(i); };

  return (
    <ol ref={ref} className={`${s.walk} wide`} aria-label={label}>
      {steps.map((step, i) => (
        <li
          key={step.title}
          className={i === current ? `${s.step} ${s.on}` : s.step}
          tabIndex={0}
          onPointerEnter={() => pick(i)}
          onFocus={() => pick(i)}
        >
          <p className={s.title}>{step.title}</p>
          <p className={s.text}>{step.text}</p>
          {code[i] && <pre className={s.code}><code>{code[i]}</code></pre>}
        </li>
      ))}
    </ol>
  );
}
