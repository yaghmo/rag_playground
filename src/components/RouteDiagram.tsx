"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion, type AnimationSequence } from "motion/react";
import { useFitText } from "./FlowDiagram";
import f from "./FlowDiagram.module.css";
import s from "./RouteDiagram.module.css";

/** Every stage of the course, the report's lane first, then the question's. */
export const STAGES = ["read", "cut", "embed", "store", "question", "plan", "search", "reorder", "send", "answer"] as const;
type Stage = (typeof STAGES)[number];

/** Boxes (x, y, w; 60 tall), the arrows in drawing order (the last is the dashed lookup), and where a token rests. */
export interface RouteLayout { view: [number, number]; boxes: Record<Stage, [number, number, number]>; paths: string[]; stops: Record<Stage, [number, number]> }

const H = 60;
const col = [10, 156, 301, 447, 592, 738];
const row = [10, 106, 202, 298];
// the question's lane starts half a step lower, so its tokens never rest beside the store's
const qrow = [58, 154, 250, 346, 442, 538];

// tokens ride a rail above the report's lane and below the question's, so they never cover a label
export const wide: RouteLayout = {
  view: [868, 290],
  boxes: {
    read: [col[0], 46, 120], cut: [col[1], 46, 120], embed: [col[2], 46, 120], store: [col[3], 46, 120],
    question: [col[0], 184, 120], plan: [col[1], 184, 120], search: [col[2], 184, 120],
    reorder: [col[3], 184, 120], send: [col[4], 184, 120], answer: [col[5], 184, 120],
  },
  paths: [
    "M130 76 H154", "M276 76 H299", "M421 76 H445",
    "M130 214 H154", "M276 214 H299", "M421 214 H445", "M567 214 H590", "M712 214 H736",
    "M507 106 C507 145 361 145 361 182",
  ],
  stops: {
    read: [70, 22], cut: [216, 22], embed: [361, 22], store: [507, 22],
    question: [70, 268], plan: [216, 268], search: [361, 268], reorder: [507, 268], send: [652, 268], answer: [798, 268],
  },
};

// on a phone the two lanes stand side by side and the tokens ride the channel between them
export const tall: RouteLayout = {
  view: [340, 608],
  boxes: {
    read: [10, row[0], 120], cut: [10, row[1], 120], embed: [10, row[2], 120], store: [10, row[3], 120],
    question: [210, qrow[0], 120], plan: [210, qrow[1], 120], search: [210, qrow[2], 120],
    reorder: [210, qrow[3], 120], send: [210, qrow[4], 120], answer: [210, qrow[5], 120],
  },
  paths: [
    "M70 70 V104", "M70 166 V200", "M70 262 V296",
    "M270 118 V152", "M270 214 V248", "M270 310 V344", "M270 406 V440", "M270 502 V536",
    "M130 328 C170 328 170 280 208 280",
  ],
  stops: {
    read: [170, 40], cut: [170, 136], embed: [170, 232], store: [170, 328],
    question: [170, 88], plan: [170, 184], search: [170, 280], reorder: [170, 376], send: [170, 472], answer: [170, 568],
  },
};

// six candidates; the three the reorder puts first (blueprint, not a run)
const CANDIDATES = [-22.5, -13.5, -4.5, 4.5, 13.5, 22.5];
const GOOD = [1, 3, 5];

function Tokens() {
  return (
    <g className={s.tokens}>
      <g data-t="page" style={{ opacity: 0 }}>
        <path d="M-11 -15 H5 L11 -9 V15 H-11 Z" />
        <path d="M5 -15 V-9 H11 M-6 -5 H6 M-6 0 H6 M-6 5 H6 M-6 10 H2" className={s.line} />
      </g>
      <g data-t="bars" style={{ opacity: 0 }}>
        {[-20, 0, 20].map((x) => (
          <g key={x}>
            <rect x={x - 7} y={-10} width={14} height={20} rx={1} />
            <path d={`M${x - 3} -4 H${x + 3} M${x - 3} 1 H${x + 3}`} className={s.line} />
          </g>
        ))}
      </g>
      <g data-t="dots" style={{ opacity: 0 }}>
        {[-20, 0, 20].flatMap((x) => [-9, -3, 3, 9].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={2.2} className={s.ink} />))}
      </g>
      <g data-t="stack" style={{ opacity: 0 }}>
        {[-10, -2, 6].map((y) => <rect key={y} x={-16} y={y} width={32} height={6} rx={1} className={s.wash} />)}
      </g>
      <g data-t="ask" style={{ opacity: 0 }}>
        <path d="M-16 -12 H16 V8 H-4 L-10 14 V8 H-16 Z" />
        <path d="M-9 -5 H9 M-9 1 H3" className={s.line} />
      </g>
      <g data-t="planned" style={{ opacity: 0 }}>
        <path d="M-24 -12 H8 V8 H-12 L-18 14 V8 H-24 Z" />
        <path d="M-17 -5 H1 M-17 1 H-5" className={s.line} />
        <rect x={12} y={-8} width={14} height={10} rx={2} className={s.wash} />
      </g>
      <g data-t="cands" style={{ opacity: 0 }}>
        {CANDIDATES.map((x, i) => (
          <g key={x} data-cand={i}>
            <circle cx={x} cy={0} r={3.5} />
            {GOOD.includes(i) && <circle cx={x} cy={0} r={3.5} className={s.ink} data-good style={{ opacity: 0 }} />}
          </g>
        ))}
      </g>
      <g data-t="sent" style={{ opacity: 0 }}>
        {[-9, 0, 9].map((x) => <circle key={x} cx={x} cy={0} r={3.5} className={s.ink} />)}
      </g>
      <g data-t="answer" style={{ opacity: 0 }}>
        <path d="M-16 -12 H16 V8 H4 L10 14 V8 H-16 Z" className={s.wash} />
        <path d="M-6 -2 L-2 2 L6 -6" className={s.line} />
      </g>
    </g>
  );
}

function Drawing({ layout, labels, title, className, svgRef }: {
  layout: RouteLayout; labels: Record<string, [string, string]>; title: string; className: string;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  const id = `route-arrow-${layout.view[0]}`;
  useFitText(svgRef);
  const last = layout.paths.length - 1;
  return (
    <svg ref={svgRef} viewBox={`0 0 ${layout.view[0]} ${layout.view[1]}`} role="img" aria-label={title} className={`${f.svg} ${className}`}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--soft)" />
        </marker>
      </defs>
      {STAGES.map((k) => {
        const [x, y, w] = layout.boxes[k];
        return (
          <g key={k} className={f.node}>
            <rect x={x} y={y} width={w} height={H} rx="4" />
            <rect x={x} y={y} width={w} height={H} rx="4" className={s.glow} data-glow={k} style={{ opacity: 0 }} />
            <text x={x + w / 2} y={y + 27} data-fit={w - 12} lengthAdjust="spacingAndGlyphs">{labels[k][0]}</text>
            <text x={x + w / 2} y={y + 46} data-fit={w - 12} lengthAdjust="spacingAndGlyphs" className={f.note}>{labels[k][1]}</text>
          </g>
        );
      })}
      {layout.paths.map((d, i) => (
        <path key={i} d={d} pathLength={i === last ? undefined : 1} className={i === last ? `${f.link} ${f.dashed}` : f.link} markerEnd={`url(#${id})`} />
      ))}
      <path d={layout.paths[last]} className={s.lookup} data-lookup style={{ opacity: 0 }} />
      <Tokens />
    </svg>
  );
}

const EASE = [0.16, 1, 0.3, 1] as const;

/** The whole play, for one drawing: each token rides to its stage, then turns into the next one there. */
function sequence(svg: SVGSVGElement, stops: RouteLayout["stops"]): AnimationSequence {
  const tok = (k: string) => svg.querySelector<SVGGElement>(`[data-t="${k}"]`)!;
  const glow = (k: Stage) => svg.querySelector<SVGRectElement>(`[data-glow="${k}"]`)!;
  const seq: AnimationSequence = [];
  let t = 0;
  const at = (x: [number, number]) => ({ x: [x[0], x[0]], y: [x[1], x[1]] });

  // reset everything first, so "Play again" starts from the bare route
  for (const el of svg.querySelectorAll<SVGElement>("[data-t], [data-glow], [data-good], [data-lookup]")) seq.push([el, { opacity: 0 }, { duration: 0, at: 0 }]);
  for (const el of svg.querySelectorAll<SVGGElement>("[data-cand]")) seq.push([el, { x: 0 }, { duration: 0, at: 0 }]);

  const appear = (k: string, st: Stage) => {
    seq.push([glow(st), { opacity: 1 }, { duration: 0.3, at: t }]);
    seq.push([tok(k), { ...at(stops[st]), opacity: [0, 1], scale: [0.7, 1] }, { duration: 0.45, at: t, ease: EASE }]);
    t += 0.8;
  };
  const ride = (k: string, from: Stage, to: Stage) => {
    seq.push([tok(k), { x: [stops[from][0], stops[to][0]], y: [stops[from][1], stops[to][1]] }, { duration: 0.6, at: t, ease: EASE }]);
    seq.push([glow(from), { opacity: 0 }, { duration: 0.3, at: t + 0.2 }]);
    seq.push([glow(to), { opacity: 1 }, { duration: 0.3, at: t + 0.35 }]);
    t += 0.7;
  };
  const become = (a: string, b: string, st: Stage) => {
    seq.push([tok(a), { opacity: 0, scale: 0.7 }, { duration: 0.25, at: t }]);
    seq.push([tok(b), { ...at(stops[st]), opacity: [0, 1], scale: [0.7, 1] }, { duration: 0.4, at: t + 0.12, ease: EASE }]);
    t += 0.75;
  };

  appear("page", "read");
  ride("page", "read", "cut"); become("page", "bars", "cut");
  ride("bars", "cut", "embed"); become("bars", "dots", "embed");
  ride("dots", "embed", "store"); become("dots", "stack", "store");
  seq.push([glow("store"), { opacity: 0 }, { duration: 0.3, at: t }]);
  t += 0.3;

  appear("ask", "question");
  ride("ask", "question", "plan"); become("ask", "planned", "plan");
  ride("planned", "plan", "search");
  // the search reads what the store holds
  seq.push([svg.querySelector("[data-lookup]")!, { opacity: [0, 1, 0] }, { duration: 1, at: t }]);
  seq.push([tok("stack"), { scale: [1, 1.15, 1] }, { duration: 0.6, at: t + 0.2 }]);
  t += 0.6;
  become("planned", "cands", "search");
  ride("cands", "search", "reorder");
  // the reorder puts the good candidates first and marks them
  const order = [...GOOD, ...CANDIDATES.map((_, i) => i).filter((i) => !GOOD.includes(i))];
  for (const el of svg.querySelectorAll<SVGGElement>("[data-cand]")) {
    const i = Number(el.dataset.cand);
    seq.push([el, { x: (order.indexOf(i) - i) * 9 }, { duration: 0.6, at: t, ease: EASE }]);
  }
  for (const el of svg.querySelectorAll<SVGElement>("[data-good]")) seq.push([el, { opacity: 1 }, { duration: 0.3, at: t + 0.4 }]);
  t += 1;
  ride("cands", "reorder", "send"); become("cands", "sent", "send");
  ride("sent", "send", "answer"); become("sent", "answer", "answer");
  return seq;
}

/**
 * The whole route of the course as one blueprint: a report goes through Read, Cut, Embed and Store, then a question
 * through Plan, Search, Reorder, Send and Answer. Still until Play; reduced motion jumps to the last frame.
 */
export function RouteDiagram({ labels, title, play, replay }: {
  labels: Record<string, [string, string]>; title: string; play: string; replay: string;
}) {
  const wideRef = useRef<SVGSVGElement>(null);
  const tallRef = useRef<SVGSVGElement>(null);
  const [played, setPlayed] = useState(false);
  const running = useRef<{ stop: () => void }[]>([]);
  const reduced = useReducedMotion();

  useEffect(() => () => running.current.forEach((c) => c.stop()), []);

  const start = () => {
    running.current.forEach((c) => c.stop());
    // both drawings play: only one is shown, and the other must be ready if the window is resized
    running.current = ([[wideRef, wide], [tallRef, tall]] as const).map(([ref, layout]) => {
      const controls = animate(sequence(ref.current!, layout.stops));
      if (reduced) controls.complete();
      return controls;
    });
    setPlayed(true);
  };

  return (
    <div className={`${f.box} ${s.route}`}>
      <Drawing layout={wide} labels={labels} title={title} className={f.wide} svgRef={wideRef} />
      <Drawing layout={tall} labels={labels} title={title} className={f.tall} svgRef={tallRef} />
      <button type="button" className={s.play} onClick={start}>{played ? replay : play}</button>
    </div>
  );
}
