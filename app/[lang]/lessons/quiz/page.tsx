import type { Metadata } from "next";
import { t, type Locale } from "@/lib/i18n/t";
import { quiz } from "@/lib/quiz.content";
import { lessons } from "@/lib/registry";
import { LessonLayout } from "@/components/LessonLayout";
import { Quiz } from "@/components/Quiz";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${t(lang, "lesson.quiz")} · ${t(lang, "site.title")}`, description: quiz[lang].description };
}

export default async function QuizLesson({ params }: Params) {
  const { lang } = await params;
  const c = quiz[lang];
  const total = c.questions.length;
  const copy = {
    questions: c.questions,
    questionOf: c.questions.map((_, i) => c.questionOf(i + 1, total)),
    right: c.right, wrong: c.wrong, next: c.next, seeScore: c.seeScore, again: c.again, missed: c.missed, startLessons: c.startLessons,
    scores: Array.from({ length: total + 1 }, (_, n) => c.scoreOf(n, total)),
    tiers: c.tiers,
    lessonTitles: Object.fromEntries(lessons.map((l) => [l.slug, t(lang, l.titleKey)])),
    hrefs: Object.fromEntries(lessons.map((l) => [l.slug, `/${lang}/lessons/${l.slug}`])),
  };
  return (
    <LessonLayout locale={lang} slug="quiz" lead={c.idea} toc={[{ id: "quiz", label: c.toc.quiz }]}>
      <h2 id="quiz">{c.quizTitle}</h2>
      <Quiz c={copy} />
    </LessonLayout>
  );
}
