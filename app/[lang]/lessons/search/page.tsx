import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { MODES, search } from "@/lib/search.content";
import saved from "@/lib/search.saved.json";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, TeamQuestion } from "@/components/blocks";
import { CountUp } from "@/components/CountUp";
import { FlowDiagram, type FlowEdge, type FlowLayout } from "@/components/FlowDiagram";
import { SearchResults } from "@/components/SearchResults";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.search")} · ${t(lang, "site.title")}`, description: search[lang].description };
}

// the question splits into two rankings that meet again in the merge
const wide: FlowLayout = {
  view: [868, 240],
  boxes: { question: [10, 90, 150], bm25: [220, 20, 170], vector: [220, 160, 170], fuse: [460, 90, 170], top: [700, 90, 158] },
  paths: [
    "M160 120 C190 120 190 50 218 50", "M160 120 C190 120 190 190 218 190",
    "M390 50 C425 50 425 120 458 120", "M390 190 C425 190 425 120 458 120",
    "M630 120 H698",
  ],
};
const tall: FlowLayout = {
  view: [340, 380],
  boxes: { question: [90, 10, 160], bm25: [10, 110, 150], vector: [180, 110, 150], fuse: [90, 210, 160], top: [90, 310, 160] },
  paths: [
    "M170 70 C170 90 85 90 85 108", "M170 70 C170 90 255 90 255 108",
    "M85 170 C85 190 170 190 170 208", "M255 170 C255 190 170 190 170 208",
    "M170 270 V308",
  ],
};
const edges: FlowEdge[] = [{ step: 0 }, { step: 0 }, { step: 1 }, { step: 1 }, { step: 2 }];

export default async function SearchLesson({ params }: Params) {
  const { lang } = await params;
  const c = search[lang];
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "results", label: c.toc.results },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="search" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram wide={wide} tall={tall} labels={c.flow} edges={edges} hot="fuse" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={3} />

      <h2 id="results">{c.resultsTitle}</h2>
      <p>{c.resultsIntro}</p>
      {saved.questions.map((q, i) => (
        <SearchResults key={q.id} q={q} modes={MODES} names={c.modeNames} columns={c.resultColumns} note={c.notes[i]} rankFound={c.rankFound} rankMissing={c.rankMissing} locale={lang} />
      ))}
      <p className="note">{c.resultsSource}</p>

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
