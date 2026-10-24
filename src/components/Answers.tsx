import s from "./Answers.module.css";

export interface AnswerItem { label: string; answer: string; correct: boolean; note?: string }

/**
 * One saved question answered several ways: the reference, then each setting's real answer and its verdict.
 * The question and the answers are the benchmark's and the model's own words, in English on every page.
 */
export function Answers({ question, reference, items, labels }: {
  question: string; reference: string; items: AnswerItem[];
  labels: { reference: string; right: string; wrong: string };
}) {
  return (
    <figure className={`${s.answers} wide`}>
      <blockquote className={s.question} lang="en">{question}</blockquote>
      <p className={s.reference}><span className={s.refLabel}>{labels.reference}</span> <span lang="en">{reference}</span></p>
      <ol className={s.list}>
        {items.map((it) => (
          <li key={it.label} className={it.correct ? s.right : s.wrong}>
            <p className={s.head}>
              <span className={s.label}>{it.label}</span>
              <span className={s.verdict}>{it.correct ? labels.right : labels.wrong}</span>
            </p>
            <p className={s.answer} lang="en">{it.answer}</p>
            {it.note && <p className={s.note}>{it.note}</p>}
          </li>
        ))}
      </ol>
    </figure>
  );
}
