import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { chunks } from "@/lib/chunks.content";
import { line } from "@/lib/flow";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { ChunkDemo } from "@/components/ChunkDemo";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram } from "@/components/FlowDiagram";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.chunks")} · ${t(lang, "site.title")}`, description: chunks[lang].description };
}

const flow = line(["report", "sections", "passages", "named"]);

export default async function ChunksLesson({ params }: Params) {
  const { lang } = await params;
  const c = chunks[lang];
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "try", label: c.toc.try },
    { id: "name", label: c.toc.name },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="chunks" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram {...flow} labels={c.flow} hot="passages" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={1} />

      <h2 id="try">{c.tryTitle}</h2>
      <p>{c.tryIntro}</p>
      <ChunkDemo labels={c.demo} locale={lang} />

      <h2 id="name">{c.nameTitle}</h2>
      <p>{c.name}</p>

      <h2 id="finding" className="visually-hidden">{c.findingTitle}</h2>
      <Finding figure={c.findingFigure} text={c.findingText} sample={c.findingSample}>
        <CountUp text={c.findingFigure} />
      </Finding>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((l) => <li key={l}>{l}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
