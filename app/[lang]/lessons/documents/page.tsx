import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { documents } from "@/lib/documents.content";
import saved from "@/lib/documents.saved.json";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, Finding, ForEngineers, Shot, TeamQuestion } from "@/components/blocks";
import { FlowDiagram } from "@/components/FlowDiagram";
import { line } from "@/lib/flow";
import { CountUp } from "@/components/CountUp";
import { SavedTabs } from "@/components/SavedTabs";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.documents")} · ${t(lang, "site.title")}`, description: documents[lang].description };
}

const READERS = ["pypdfium2", "markitdown", "docling"] as const;
const flow = line(["file", "reader", "text", "passages"]);

export default async function DocumentsLesson({ params }: Params) {
  const { lang } = await params;
  const c = documents[lang];
  const toc = [
    { id: "flow", label: c.toc.flow },
    { id: "compare", label: c.toc.compare },
    { id: "page", label: c.toc.page },
    { id: "header", label: c.toc.header },
    { id: "finding", label: c.toc.finding },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="documents" lead={c.idea} toc={toc}>
      <h2 id="flow">{c.flowTitle}</h2>
      <Diagram caption={c.flowCaption}>
        <FlowDiagram {...flow} labels={c.flow} hot="reader" title={c.flowCaption} />
      </Diagram>

      <h2 id="compare">{c.compareTitle}</h2>
      <Compare caption={c.compareCaption} columns={c.compare.columns} rows={c.compare.rows} highlight={2} />

      <h2 id="page">{c.pageTitle}</h2>
      <div className="beside wide">
        <div>
          <p>{c.pageIntro}</p>
          <p className="note">{c.savedSource}</p>
        </div>
        <Shot src="/reports/3m-2018-p58.webp" alt={c.shotAlt} width={1158} height={1072} caption={c.shotCaption} />
      </div>
      <SavedTabs label={c.pageTitle} tabs={READERS.map((r) => ({ label: c.savedTitles[r], text: saved[r] }))} />

      <h2 id="header">{c.headerTitle}</h2>
      <p>{c.header}</p>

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
