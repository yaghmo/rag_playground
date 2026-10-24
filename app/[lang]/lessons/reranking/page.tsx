import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { reranking } from "@/lib/reranking.content";
import saved from "@/lib/reranking.saved.json";
import { line } from "@/lib/flow";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { Answers } from "@/components/Answers";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram } from "@/components/FlowDiagram";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.reranking")} · ${t(lang, "site.title")}`, description: reranking[lang].description };
}

const flow = line(["candidates", "order", "first", "answer"]);

export default async function RerankingLesson({ params }: Params) {
  const { lang } = await params;
  const c = reranking[lang];
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "demo", label: c.toc.demo },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="reranking" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram {...flow} labels={c.flow} hot="order" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={3} />

      <h2 id="demo">{c.demoTitle}</h2>
      <p>{c.demoIntro}</p>
      <Answers
        question={saved.question}
        reference={saved.reference}
        items={saved.items.map((i) => ({ label: c.settings[i.key as keyof typeof c.settings], answer: i.answer, correct: i.correct }))}
        labels={c.answerLabels}
      />
      <p className="note">{c.demoSource}</p>

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>
      <p>{c.limit}</p>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((l) => <li key={l}>{l}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
