import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { t, type Locale } from "@/lib/i18n/t";
import { fill, notebook, settingLine } from "@/lib/notebook.content";
import { Bm25 } from "@/lib/playground/bm25";
import { decodeF16Base64 } from "@/lib/playground/fp16";
import { retrieve } from "@/lib/playground/notebook";
import type { Library, Settings } from "@/lib/playground/types";
import { LessonLayout } from "@/components/LessonLayout";
import { ForEngineers, TeamQuestion } from "@/components/blocks";
import { Notebook, type LibFile, type Prepared } from "@/components/Notebook";
import s from "@/components/Notebook.module.css";

type Params = { params: Promise<{ lang: Locale }> };

// read at build: the ready-made report's passages at 256 and its prepared questions are in the server HTML
const dir = join(process.cwd(), "public", "playground", "sample");
const read = <T,>(name: string) => JSON.parse(readFileSync(join(dir, name), "utf-8")) as T;
const meta = read<{ title: string; source: string; pages: number[] }>("meta.json");
const initial = read<LibFile>("browser-256.json");
type QuestionFile = Omit<Prepared, "savedPassages">;

// each saved answer was made on the browser reading at 256 (scripts/build_notebook_sample.py): find its passages again
const lib: Library = {
  size: 256, docs: [{ name: "AMD", title: meta.title, kind: "report" }],
  chunks: initial.chunks.map((c) => ({ doc: 0, page: c.page, text: c.text, tokens: c.tokens })),
  vectors: decodeF16Base64(initial.vectors),
};
const bm25 = new Bm25(lib.chunks.map((c) => c.text));
const questions: Prepared[] = read<QuestionFile[]>("questions.json").map((q) => {
  const setting: Settings = q.saved.setting;
  if (setting.size !== 256 || setting.plan) throw new Error(`${q.id}: saved answer not on the shipped 256 plan-off cut`);
  const hits = retrieve(lib, bm25, [{ text: q.question, vector: decodeF16Base64(q.vector) }], setting);
  return {
    ...q,
    savedPassages: hits.map(({ chunk, rank }) => {
      const c = initial.chunks[chunk];
      return { text: c.text, page: meta.pages[c.page - 1], tokens: c.tokens, rank };
    }),
  };
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.playground")} · ${t(lang, "site.title")}`, description: notebook[lang].description };
}

export default async function PlaygroundLesson({ params }: Params) {
  const { lang } = await params;
  const c = notebook[lang];
  const toc = [
    { id: "notebook", label: c.toc.notebook },
    { id: "left-out", label: c.toc.leftOut },
    { id: "team", label: c.toc.team },
    { id: "eng", label: c.toc.eng },
  ];
  const n = (x: number) => x.toLocaleString(lang);

  return (
    <LessonLayout locale={lang} slug="playground" lead={c.idea} toc={toc}>
      <h2 id="notebook">{c.notebookTitle}</h2>
      <p>{c.intro}</p>
      <Notebook locale={lang} c={c} source={meta.source} reportPages={meta.pages} initial={initial} questions={questions} />
      <noscript>
        <p className="note">{c.noScript}</p>
        <ol className={s.static}>
          {questions.map((q) => (
            <li key={q.id}>
              <h3 lang="en">{q.question}</h3>
              <p className={s.small}>
                {fill(c.turn.saved, { date: new Date(`${q.saved.date}T12:00:00Z`).toLocaleDateString(lang, { dateStyle: "long", timeZone: "UTC" }), setting: settingLine(c, q.saved.setting), model: q.saved.model })}
              </p>
              <p className={s.answer} lang="en">{q.saved.answer}</p>
              <p className={s.label}>{c.turn.reference}</p>
              <p lang="en">{q.reference}</p>
              <p className={s.label}>{c.turn.sent}</p>
              <ol className={s.allList}>
                {q.savedPassages.map((p, i) => (
                  <li key={i}>
                    <p className={`${s.meta} num`}>[{i + 1}] {fill(c.turn.rank, { p: p.page, r: p.rank, t: n(p.tokens) })}</p>
                    <p className={s.passageText} lang="en">{p.text}</p>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </noscript>

      <h2 id="left-out">{c.leftOutTitle}</h2>
      <ul>
        {c.leftOut.map((l) => (
          <li key={l.text}>{l.text} <Link href={`/${lang}/lessons/${l.slug}`}>{l.where}</Link></li>
        ))}
      </ul>

      <TeamQuestion locale={lang} id="team">{c.teamQuestion}</TeamQuestion>

      <ForEngineers locale={lang} id="eng">
        <p>{c.engIntro}</p>
        <ul>{c.eng.map((line) => <li key={line}>{line}</li>)}</ul>
      </ForEngineers>
    </LessonLayout>
  );
}
