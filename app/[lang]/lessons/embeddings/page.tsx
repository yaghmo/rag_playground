import type { Metadata } from "next";
import Image from "next/image";
import { t, type Locale } from "@/lib/i18n/t";
import { embeddings } from "@/lib/embeddings.content";
import { LessonLayout } from "@/components/LessonLayout";
import { Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { EmbedDemo, type EmbedDemoLabels } from "@/components/EmbedDemo";
import { CountUp } from "@/components/CountUp";
import { PipelineDiagram } from "@/components/PipelineDiagram";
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

// toy plot: money on x, animals on y; 0..1 maps inside the frame (40..390, 30..290) so no point sits on its edge
const px = (x: number) => 70 + x * 300;
const py = (y: number) => 250 - y * 190;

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
              <tr key={r[0]} tabIndex={0}>{r.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i} className="num">{cell}</td>))}</tr>
            ))}
          </tbody>
        </table>
        <svg viewBox="0 0 420 330" role="img" aria-label={c.toyPlotLabel}>
          <rect x="40" y="30" width="350" height="260" rx="4" fill="var(--bg)" />
          <text x="215" y="318" textAnchor="middle" className={s.axis}>{c.axisMoney} →</text>
          <text x="20" y="160" textAnchor="middle" className={s.axis} transform="rotate(-90 20 160)">{c.axisAnimals} →</text>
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
        <PipelineDiagram labels={c.pipeline} title={c.pipelineCaption} />
      </Diagram>

      <h2 id="try">{c.tryTitle}</h2>
      <div className={`${s.tryHead} wide`}>
        <p>{c.tryIntro}</p>
        <figure className={s.source}>
          <span className={s.crop}>
            <span className={s.inner}>
              <Image src="/reports/3m-2018-p58.webp" alt="" width={1158} height={1072} sizes="(min-width: 64rem) 22rem, 90vw" />
              {/* "Total current assets 13,709", as a fraction of the cropped page's height */}
              <span className={s.mark} style={{ top: "34.2%", height: "2.2%" }} />
            </span>
          </span>
          <figcaption>{c.trySource}</figcaption>
        </figure>
      </div>
      <EmbedDemo labels={demoLabels(lang)} locale={lang} />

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
