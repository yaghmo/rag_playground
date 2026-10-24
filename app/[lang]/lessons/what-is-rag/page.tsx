import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { walkCode, whatIsRag } from "@/lib/what-is-rag.content";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, Shot, TeamQuestion } from "@/components/blocks";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram, type FlowEdge, type FlowLayout } from "@/components/FlowDiagram";
import { QuestionWalk } from "@/components/QuestionWalk";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.what-is-rag")} · ${t(lang, "site.title")}`, description: whatIsRag[lang].description };
}

// top lane: a document, prepared once; bottom lane: a question, every time. The dashed link is the search
// reading what the store holds.
const wide: FlowLayout = {
  view: [868, 230],
  boxes: {
    parse: [10, 20, 170], chunk: [236, 20, 170], embed: [462, 20, 170], store: [688, 20, 170],
    question: [10, 150, 170], plan: [236, 150, 170], search: [462, 150, 170], answer: [688, 150, 170],
  },
  paths: [
    "M180 50 H234", "M406 50 H460", "M632 50 H686",
    "M773 80 C773 116 547 112 547 148",
    "M180 180 H234", "M406 180 H460", "M632 180 H686",
  ],
};

const tall: FlowLayout = {
  view: [340, 380],
  boxes: {
    parse: [10, 10, 140], chunk: [10, 110, 140], embed: [10, 210, 140], store: [10, 310, 140],
    question: [190, 10, 140], plan: [190, 110, 140], search: [190, 210, 140], answer: [190, 310, 140],
  },
  paths: [
    "M80 70 V108", "M80 170 V208", "M80 270 V308",
    "M150 340 C170 340 170 240 188 240",
    "M260 70 V108", "M260 170 V208", "M260 270 V308",
  ],
};

const edges: FlowEdge[] = [
  { step: 0 }, { step: 1 }, { step: 2 },
  { step: 3, dashed: true },
  { step: 3 }, { step: 4 }, { step: 5 },
];

export default async function WhatIsRagLesson({ params }: Params) {
  const { lang } = await params;
  const c = whatIsRag[lang];
  const toc = [
    { id: "compare", label: c.toc.compare },
    { id: "flow", label: c.toc.flow },
    { id: "walk", label: c.toc.walk },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="what-is-rag" lead={c.idea} toc={toc}>
      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} />

      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram wide={wide} tall={tall} labels={c.flow} edges={edges} hot="plan" title={c.flowCaption} />
      </Diagram>

      <h2 id="walk">{c.walkTitle}</h2>
      <p>{c.walkIntro}</p>
      <QuestionWalk steps={c.walk} code={walkCode} label={c.walkTitle} />
      <div className="beside wide">
        <div>
          <p>{c.walkPlain}</p>
          <p className="note">{c.walkSource}</p>
        </div>
        {/* cash and trade receivables, then total current liabilities, as fractions of the cropped page's height */}
        <Shot src="/reports/amcor-2023-p51.webp" alt={c.shotAlt} width={1224} height={918} caption={c.shotCaption}
          marks={[{ top: "18.4%", height: "5.2%" }, { top: "87.6%", height: "2.6%" }]} />
      </div>

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((line) => <li key={line}>{line}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
