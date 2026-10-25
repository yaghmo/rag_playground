import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { query } from "@/lib/query.content";
import example from "@/lib/rewrite-example.json";
import { line } from "@/lib/flow";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram } from "@/components/FlowDiagram";
import { RewriteDemo } from "@/components/RewriteDemo";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.query")} · ${t(lang, "site.title")}`, description: query[lang].description };
}

const flow = line(["conversation", "plan", "searches", "search"]);
const VERSIONS = ["typed", "allTurns", "human", "planner"] as const;

export default async function QueryLesson({ params }: Params) {
  const { lang } = await params;
  const c = query[lang];
  const score = (n: number) => n.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "try", label: c.toc.try },
    { id: "versions", label: c.toc.versions },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="query" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram {...flow} labels={c.flow} hot="plan" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={0} />

      <h2 id="try">{c.tryTitle}</h2>
      <p>{c.tryIntro}</p>
      <RewriteDemo labels={c.demo} freeTier={t(lang, "block.freeTier")} />

      <h2 id="versions">{c.versionsTitle}</h2>
      <p>{c.versionsIntro}</p>
      <Compare
        caption={c.versionsSource}
        columns={c.versionsColumns}
        rows={VERSIONS.map((v) => [c.versions[v], score(example.scores[v])])}
        highlight={3}
      />

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>
      <p>{c.modelNote}</p>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((l) => <li key={l}>{l}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
