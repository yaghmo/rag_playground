"use client";

import { useEffect, useRef } from "react";
import { animate, inView, useReducedMotion } from "motion/react";
import s from "./FlowDiagram.module.css";

/** Box at x, y with width w; every box is H tall. Keys index the labels. */
export type FlowBox = [x: number, y: number, w: number];
export interface FlowLayout { view: [number, number]; boxes: Record<string, FlowBox>; paths: string[] }
/** One per path, in drawing order: the step it draws in, and whether it is a dashed (lookup) link. */
export interface FlowEdge { step: number; dashed?: boolean }

const H = 60;

/** A `text[data-fit]` wider than its box is squeezed to fit; measured once the font has loaded and each time the
 * drawing shows (the wide and tall drawings swap with display: none, which measures as zero). */
export function useFitText(ref: React.RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const fit = () => {
      for (const t of svg.querySelectorAll<SVGTextElement>("text[data-fit]")) {
        t.removeAttribute("textLength");
        if (t.getComputedTextLength() > Number(t.dataset.fit)) t.setAttribute("textLength", t.dataset.fit!);
      }
    };
    const watch = new ResizeObserver(fit);
    watch.observe(svg);
    document.fonts.ready.then(fit);
    return () => watch.disconnect();
  }, [ref]);
}

function Drawing({ layout, labels, edges, hot, title, className }: {
  layout: FlowLayout; labels: Record<string, [string, string]>; edges: FlowEdge[]; hot?: string; title: string; className: string;
}) {
  const id = `arrow-${layout.view[0]}-${layout.view[1]}`;
  const ref = useRef<SVGSVGElement>(null);
  useFitText(ref);

  return (
    <svg ref={ref} viewBox={`0 0 ${layout.view[0]} ${layout.view[1]}`} role="img" aria-label={title} className={`${s.svg} ${className}`}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--soft)" />
        </marker>
      </defs>
      {Object.entries(layout.boxes).map(([k, [x, y, w]]) => (
        <g key={k} className={k === hot ? `${s.node} ${s.hot}` : s.node}>
          <rect x={x} y={y} width={w} height={H} rx="4" />
          <text x={x + w / 2} y={y + 27} data-fit={w - 12} lengthAdjust="spacingAndGlyphs">{labels[k][0]}</text>
          <text x={x + w / 2} y={y + 46} data-fit={w - 12} lengthAdjust="spacingAndGlyphs" className={s.note}>{labels[k][1]}</text>
        </g>
      ))}
      {layout.paths.map((d, i) => (
        <path key={i} d={d} pathLength={edges[i].dashed ? undefined : 1} data-step={edges[i].step} className={edges[i].dashed ? `${s.link} ${s.dashed}` : s.link} markerEnd={`url(#${id})`} />
      ))}
    </svg>
  );
}

/**
 * A flow, wide on desktop and stacked on phones. When it enters, the arrows draw in the order the data moves.
 * The server HTML shows it complete; reduced motion or a drawing already on screen at load: no motion.
 */
export function FlowDiagram({ wide, tall, labels, edges, hot, title }: {
  wide: FlowLayout; tall: FlowLayout; labels: Record<string, [string, string]>; edges: FlowEdge[]; hot?: string; title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced || root.getBoundingClientRect().top < innerHeight) return;
    const paths = Array.from(root.querySelectorAll<SVGPathElement>("path[data-step]"));
    const solid = paths.filter((p) => !p.classList.contains(s.dashed));
    for (const p of paths) p.style.opacity = "0";
    return inView(root, () => {
      for (const p of paths) {
        const delay = 0.3 * Number(p.dataset.step);
        animate(p, { opacity: 1 }, { duration: 0.2, delay });
        if (solid.includes(p)) animate(p, { strokeDashoffset: [1, 0] }, { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] });
      }
    }, { amount: 0.5 });
  }, [reduced]);

  return (
    <div ref={ref} className={s.box}>
      <Drawing layout={wide} labels={labels} edges={edges} hot={hot} title={title} className={s.wide} />
      <Drawing layout={tall} labels={labels} edges={edges} hot={hot} title={title} className={s.tall} />
    </div>
  );
}
