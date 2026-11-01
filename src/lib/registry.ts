export interface Lesson {
  slug: string;
  n: number;
  titleKey: string;
  ready: boolean;
}

/** The course, in order. A lesson shows in the list as "soon" until it is ready. */
export const lessons: Lesson[] = [
  { slug: "what-is-rag", n: 0, titleKey: "lesson.what-is-rag", ready: true },
  { slug: "documents", n: 1, titleKey: "lesson.documents", ready: true },
  { slug: "chunks", n: 2, titleKey: "lesson.chunks", ready: true },
  { slug: "embeddings", n: 3, titleKey: "lesson.embeddings", ready: true },
  { slug: "search", n: 4, titleKey: "lesson.search", ready: true },
  { slug: "query", n: 5, titleKey: "lesson.query", ready: true },
  { slug: "reranking", n: 6, titleKey: "lesson.reranking", ready: true },
  { slug: "answer", n: 7, titleKey: "lesson.answer", ready: true },
  { slug: "measure", n: 8, titleKey: "lesson.measure", ready: true },
  { slug: "compare", n: 9, titleKey: "lesson.compare", ready: true },
  { slug: "quiz", n: 10, titleKey: "lesson.quiz", ready: true },
  { slug: "playground", n: 11, titleKey: "lesson.playground", ready: true },
];

/** Previous and next ready lessons around `slug`. */
export function neighbours(slug: string, list: Lesson[] = lessons): { prev?: Lesson; next?: Lesson } {
  const i = list.findIndex((l) => l.slug === slug);
  const prev = list.slice(0, i).reverse().find((l) => l.ready);
  const next = list.slice(i + 1).find((l) => l.ready);
  return { ...(prev && { prev }), ...(next && { next }) };
}
