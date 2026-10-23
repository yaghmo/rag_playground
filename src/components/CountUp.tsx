"use client";

import { useEffect, useRef } from "react";
import { animate, inView, useReducedMotion } from "motion/react";

/**
 * Text whose whole numbers count up from 0 when it enters the screen ("+7 → +2"). The server HTML holds the final
 * text; text already on screen at load, or under reduced motion, stays as it is.
 */
export function CountUp({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || el.getBoundingClientRect().top < innerHeight) return;
    const nums = Array.from(el.querySelectorAll<HTMLElement>("[data-n]"));
    for (const n of nums) n.textContent = "0";
    return inView(el, () => {
      for (const n of nums) {
        const to = Number(n.dataset.n);
        animate(0, to, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { n.textContent = String(Math.round(v)); } });
      }
    }, { amount: 0.6 });
  }, [reduced]);

  return (
    <span ref={ref}>
      {text.split(/(\d+)/).map((part, i) => (i % 2 ? <span key={i} data-n={part}>{part}</span> : part))}
    </span>
  );
}
