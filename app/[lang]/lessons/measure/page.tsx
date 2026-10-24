import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { measure } from "@/lib/measure.content";
import saved from "@/lib/measure.saved.json";
import { line } from "@/lib/flow";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram } from "@/components/FlowDiagram";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.measure")} · ${t(lang, "site.title")}`, description: measure[lang].description };
}

const flow = line(["answer", "number", "llm", "verdict"]);

export default async function MeasureLesson({ params }: Params) {
  const { lang } = await params;
  const c = measure[lang];
  const verdict = (v: string) => c.verdicts[v as keyof typeof c.verdicts];
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "demo", label: c.toc.demo },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="measure" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram {...flow} labels={c.flow} hot="number" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={2} />

      <h2 id="demo">{c.demoTitle}</h2>
      <p>{c.demoIntro}</p>
      <Compare
        caption={c.demoSource}
        columns={c.demoColumns}
        rows={saved.cases.map((k) => [
          c.cases[k.id as keyof typeof c.cases], k.reference, k.answer, verdict(k.judge), verdict(k.judgeTolerance), verdict(k.code),
        ])}
      />
      <p>{c.demoQuote}</p>

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>
      <p>{c.rules}</p>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((l) => <li key={l}>{l}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
