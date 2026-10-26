import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { explorer } from "@/lib/explorer.content";
import { checkGrid } from "@/lib/explorer/grid";
import type { Grid, QuestionFile } from "@/lib/explorer/types";
import { LessonLayout } from "@/components/LessonLayout";
import { Compare, Diagram, ForEngineers } from "@/components/blocks";
import { Explorer } from "@/components/Explorer";
import { RouteDiagram } from "@/components/RouteDiagram";

type Params = { params: Promise<{ lang: Locale }> };

// read at build: the page ships the grid and the first question, so the figures and the dots are in the server HTML
const dir = join(process.cwd(), "public", "explorer");
const grid = checkGrid(JSON.parse(readFileSync(join(dir, "grid.json"), "utf-8")) as Grid);
const first = JSON.parse(readFileSync(join(dir, "q", `${grid.questions[0]}.json`), "utf-8")) as QuestionFile;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.playground")} · ${t(lang, "site.title")}`, description: explorer[lang].description };
}

export default async function PlaygroundLesson({ params }: Params) {
  const { lang } = await params;
  const c = explorer[lang];
  const n = (x: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(x);
  const mb = (chunks: number, dims: number) => `${n((chunks * dims * 4) / 1e6)} ${lang === "fr" ? "Mo" : "MB"}`;
  const cuts = [128, 256, 512].flatMap((size) => (["on", "off"] as const).map((name) => {
    const chunks = grid.chunks[`${size}|${name}|small`] ?? 0;
    return [`${c.options.size[String(size) as "128"]}, ${c.options.name[name].toLowerCase()}`, n(chunks), mb(chunks, 384), mb(grid.chunks[`${size}|${name}|base`] ?? chunks, 768)];
  }));
  const toc = [
    { id: "route", label: c.toc.route },
    { id: "explorer", label: c.toc.explorer },
    { id: "elsewhere", label: c.toc.elsewhere },
    { id: "read", label: c.toc.read },
    { id: "store", label: c.toc.store },
    { id: "eng", label: c.toc.eng },
  ];

  return (
    <LessonLayout locale={lang} slug="playground" lead={c.idea} toc={toc}>
      <h2 id="route">{c.route.title}</h2>
      <Diagram caption={c.route.caption}>
        <RouteDiagram labels={c.route.stages} title={c.route.aria} play={c.route.play} replay={c.route.replay} />
      </Diagram>

      <h2 id="explorer">{c.explorerTitle}</h2>
      <noscript><p className="note">{c.noScript}</p></noscript>
      <Explorer locale={lang} grid={grid} labels={c} initialQuestion={first} />

      <h2 id="elsewhere">{c.elsewhere.title}</h2>
      <p>{c.elsewhere.intro}</p>
      <Compare caption={c.elsewhere.caption} columns={c.elsewhere.columns} rows={c.elsewhere.rows} />

      <h2 id="read">{c.readTitle}</h2>
      <ul>{c.read.map((l) => <li key={l}>{l}</li>)}</ul>

      <h2 id="store">{c.storeTitle}</h2>
      <Compare caption={c.storeCaption} columns={c.storeColumns} rows={cuts} />

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((l) => <li key={l}>{l}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
