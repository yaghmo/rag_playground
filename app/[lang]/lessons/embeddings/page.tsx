import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { embeddings } from "@/lib/embeddings.content";
import { LessonLayout } from "@/components/LessonLayout";
import { Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { EmbedDemo, type EmbedDemoLabels } from "@/components/EmbedDemo";
import { CountUp } from "@/components/CountUp";
import s from "./lesson.module.css";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.embeddings")} · ${t(lang, "site.title")}`, description: embeddings[lang].description };
}

const request = `POST /api/embed
{ "text": "Total current assets of 3M in 2018" }

→ { "model": "gemini-embedding-2",
    "sizes": [ { "dims": 768,  "bytes": 3072,  "head": [...] },
               { "dims": 3072, "bytes": 12288, "head": [...] } ] }`;

// toy plot: money on x, animals on y, in a 0..1 square
const px = (x: number) => 60 + x * 300;
const py = (y: number) => 300 - y * 250;

function demoLabels(locale: Locale): EmbedDemoLabels {
  const k = (key: string) => t(locale, `embed.${key}`);
  return {
    inputLabel: k("inputLabel"), run: k("run"), running: k("running"), ownKey: k("ownKey"), ownKeyHint: k("ownKeyHint"),
    statusExample: k("statusExample"), statusLive: k("statusLive"), statusOwn: k("statusOwn"),
    numbers: k("numbers"), perPassage: k("perPassage"), firstNumbers: k("firstNumbers"), freeTier: t(locale, "block.freeTier"),
    reasons: {
      capped: k("reason.capped"), window: k("reason.window"), "bad-input": k("reason.badInput"),
      unavailable: k("reason.unavailable"), error: k("reason.error"),
    },
  };
}

export default async function EmbeddingsLesson({ params }: Params) {
  const { lang } = await params;
  const c = embeddings[lang];
  const toc = [
    { id: "toy", label: c.toc.toy },
    { id: "real", label: c.toc.real },
    { id: "try", label: c.toc.try },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];
  const points = c.toyRows.map((r) => ({ label: r[0], x: parseFloat(r[1].replace(",", ".")), y: parseFloat(r[2].replace(",", ".")) }));

  return (
    <LessonLayout locale={lang} slug="embeddings" lead={c.idea} toc={toc}>
      <h2 id="toy">{c.toyTitle}</h2>
      <p>{c.toyIntro}</p>
      <div className={`${s.toy} wide`}>
        <table>
          <thead><tr>{c.toyColumns.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {c.toyRows.map((r) => (
              <tr key={r[0]}>{r.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i} className="num">{cell}</td>))}</tr>
            ))}
          </tbody>
        </table>
        <svg viewBox="0 0 420 340" role="img" aria-label={c.toyPlotLabel}>
          <rect x="60" y="50" width="300" height="250" rx="4" fill="var(--bg)" />
          <text x="210" y="330" textAnchor="middle" className={s.axis}>{c.axisMoney} →</text>
          <text x="22" y="175" textAnchor="middle" className={s.axis} transform="rotate(-90 22 175)">{c.axisAnimals} →</text>
          <ellipse cx={px(0.85)} cy={py(0)} rx="52" ry="22" fill="var(--acc-bg)" />
          {points.map((p, i) => (
            <g key={p.label}>
              <circle cx={px(p.x)} cy={py(p.y)} r="8" fill={i < 2 ? "var(--acc)" : "var(--ink)"} />
              <text x={px(p.x) + (p.x > 0.5 ? -14 : 14)} y={py(p.y) - (i === 1 ? 16 : -26)} textAnchor={p.x > 0.5 ? "end" : "start"} className={s.pt}>{p.label}</text>
            </g>
          ))}
        </svg>
      </div>
      <p>{c.toyPoint}</p>

      <h2 id="real">{c.realTitle}</h2>
      <p>{c.real}</p>
      <Diagram caption={c.pipelineCaption}>
        <svg viewBox="0 0 760 200" role="img" aria-label={c.pipelineCaption} className={s.pipeline}>
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--soft)" />
            </marker>
          </defs>
          <g className={s.node}><rect x="10" y="30" width="130" height="50" rx="4" fill="var(--sheet)" /><text x="75" y="61">{c.pipeline.passage}</text></g>
          <g className={s.node}><rect x="10" y="120" width="130" height="50" rx="4" fill="var(--sheet)" /><text x="75" y="151">{c.pipeline.question}</text></g>
          <g className={s.node}><rect x="210" y="75" width="150" height="50" rx="4" fill="var(--acc)" /><text x="285" y="106" fill="var(--sheet)">{c.pipeline.embedder}</text></g>
          <g className={s.node}><rect x="430" y="75" width="150" height="50" rx="4" fill="var(--sheet)" /><text x="505" y="99">{c.pipeline.numbers}</text><text x="505" y="116" className={s.small}>[0.12, −0.40, …]</text></g>
          <g className={s.node}><rect x="640" y="75" width="110" height="50" rx="4" fill="var(--sheet)" /><text x="695" y="106">{c.pipeline.index}</text></g>
          <path d="M140 55 C180 55 180 90 208 95" className={s.link} markerEnd="url(#arrow)" />
          <path d="M140 145 C180 145 180 110 208 105" className={s.link} markerEnd="url(#arrow)" />
          <path d="M360 100 H428" className={s.link} markerEnd="url(#arrow)" />
          <path d="M580 100 H638" className={s.link} markerEnd="url(#arrow)" />
          <text x="695" y="155" className={s.small}>{c.pipeline.closest}</text>
        </svg>
      </Diagram>

      <h2 id="try">{c.tryTitle}</h2>
      <p>{c.tryIntro}</p>
      <EmbedDemo labels={demoLabels(lang)} />

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((line) => <li key={line}>{line}</li>)}</ul>
        <p>{c.engRequest}</p>
        <pre><code>{request}</code></pre>
      </ForEngineers>
    </LessonLayout>
  );
}
