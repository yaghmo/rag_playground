"use client";

import { useEffect, useRef } from "react";
import { animate, inView, useReducedMotion } from "motion/react";
import s from "./PipelineDiagram.module.css";

export interface PipelineLabels {
  passage: string; passageNote: string; question: string; questionNote: string;
  embedder: string; embedderNote: string; numbers: string; numbersNote: string;
  index: string; indexNote: string; distance: string; distanceNote: string;
  closest: string; closestNote: string;
}

type Key = "passage" | "question" | "embedder" | "pnums" | "qnums" | "index" | "distance" | "closest";
type Box = [x: number, y: number, w: number];
interface Layout { view: [number, number]; boxes: Record<Key, Box>; paths: string[] }

const H = 60;

// The flow checked with archify: passage and question each get their own numbers; the question's are compared
// with the stored ones. Edges in drawing order, with the step they appear in.
const edges: { step: number; dashed?: boolean }[] = [
  { step: 0 }, { step: 0 }, // passage, question -> embedder
  { step: 1 }, { step: 1 }, // embedder -> numbers
  { step: 2 }, { step: 2 }, // numbers -> index, distance
  { step: 3, dashed: true }, // index -> distance
  { step: 4 }, // distance -> closest
];

const wide: Layout = {
  view: [868, 260],
  boxes: {
    passage: [10, 20, 136], question: [10, 180, 136], embedder: [188, 100, 136], pnums: [366, 20, 136],
    qnums: [366, 180, 136], index: [544, 20, 136], distance: [544, 180, 136], closest: [722, 180, 136],
  },
  paths: [
    "M146 50 C167 50 167 120 186 120", "M146 210 C167 210 167 140 186 140",
    "M324 120 C345 120 345 50 364 50", "M324 140 C345 140 345 210 364 210",
    "M502 50 H542", "M502 210 H542",
    "M612 80 V178",
    "M680 210 H720",
  ],
};

const tall: Layout = {
  view: [340, 480],
  boxes: {
    passage: [10, 10, 140], question: [190, 10, 140], embedder: [10, 110, 320], pnums: [10, 210, 140],
    qnums: [190, 210, 140], index: [10, 310, 140], distance: [190, 310, 140], closest: [190, 410, 140],
  },
  paths: [
    "M80 70 V108", "M260 70 V108",
    "M80 170 V208", "M260 170 V208",
    "M80 270 V308", "M260 270 V308",
    "M150 340 H188",
    "M260 370 V408",
  ],
};

function Drawing({ layout, labels, title, className }: { layout: Layout; labels: PipelineLabels; title: string; className: string }) {
  const text: Record<Key, [string, string]> = {
    passage: [labels.passage, labels.passageNote], question: [labels.question, labels.questionNote],
    embedder: [labels.embedder, labels.embedderNote], pnums: [labels.numbers, labels.numbersNote],
    qnums: [labels.numbers, labels.numbersNote], index: [labels.index, labels.indexNote],
    distance: [labels.distance, labels.distanceNote], closest: [labels.closest, labels.closestNote],
  };
  const id = `arrow-${layout.view[0]}`;
  return (
    <svg viewBox={`0 0 ${layout.view[0]} ${layout.view[1]}`} role="img" aria-label={title} className={`${s.svg} ${className}`}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--soft)" />
        </marker>
      </defs>
      {(Object.keys(layout.boxes) as Key[]).map((k) => {
        const [x, y, w] = layout.boxes[k];
        const hot = k === "embedder";
        return (
          <g key={k} className={hot ? `${s.node} ${s.hot}` : s.node}>
            <rect x={x} y={y} width={w} height={H} rx="4" />
            <text x={x + w / 2} y={y + 27}>{text[k][0]}</text>
            <text x={x + w / 2} y={y + 46} className={s.note}>{text[k][1]}</text>
          </g>
        );
      })}
      {layout.paths.map((d, i) => (
        <path key={i} d={d} pathLength={edges[i].dashed ? undefined : 1} data-step={edges[i].step} className={edges[i].dashed ? `${s.link} ${s.dashed}` : s.link} markerEnd={`url(#${id})`} />
      ))}
    </svg>
  );
}

/**
 * The embedding flow, wide on desktop and stacked on phones. When it enters, the arrows draw in the order the
 * data moves. The server HTML shows it complete; reduced motion or a drawing already on screen at load: no motion.
 */
export function PipelineDiagram({ labels, title }: { labels: PipelineLabels; title: string }) {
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
      <Drawing layout={wide} labels={labels} title={title} className={s.wide} />
      <Drawing layout={tall} labels={labels} title={title} className={s.tall} />
    </div>
  );
}
