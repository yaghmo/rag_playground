"use client";

import { useEffect, useRef } from "react";
import { animate, inView, useReducedMotion } from "motion/react";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * A <main> whose direct children rise 24px and fade in once, as each enters the screen, 70ms apart when several
 * enter together. The server HTML shows everything; only children still below the screen at load are hidden, and
 * only once the script runs. Reduced motion: nothing moves.
 */
export function Reveal({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    // parts marked data-reveal rise one by one; without marks, each direct child rises as a whole
    const marked = root.querySelectorAll("[data-reveal]");
    const parts = Array.from(marked.length ? marked : root.children);
    const below = parts.filter((el) => el.getBoundingClientRect().top > innerHeight) as HTMLElement[];
    for (const el of below) { el.style.opacity = "0"; el.style.transform = "translateY(24px)"; }
    let batch = 0;
    let frame = 0;
    const stop = inView(below, (el) => {
      if (!frame) frame = requestAnimationFrame(() => { batch = 0; frame = 0; });
      animate(el, { opacity: 1, y: 0 }, { duration: 0.6, ease, delay: 0.07 * batch++ });
    }, { amount: 0.15 });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      for (const el of below) { el.style.opacity = ""; el.style.transform = ""; }
    };
  }, [reduced]);

  return <main ref={ref} className={className}>{children}</main>;
}
