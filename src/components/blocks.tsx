import { t, type Locale } from "@/lib/i18n/t";
import s from "./blocks.module.css";

export function Diagram({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className={`${s.diagram} wide`}>
      <div className={s.frame}>{children}</div>
      <figcaption className={s.caption}>{caption}</figcaption>
    </figure>
  );
}

/** A measured result: the figure, what it means, and the test it comes from (always printed). */
export function Finding({ figure, text, sample, children }: { figure: string; text: string; sample: string; children?: React.ReactNode }) {
  return (
    <section className={`${s.finding} wide`}>
      <p className={`${s.figure} num`}>{children ?? figure}</p>
      <div>
        <p className={s.findingText}>{text}</p>
        <p className={s.sample}>{sample}</p>
      </div>
    </section>
  );
}

export function ForEngineers({ locale, id, children }: { locale: Locale; id?: string; children: React.ReactNode }) {
  return (
    <details className={s.eng} id={id}>
      <summary>{t(locale, "block.engineers")}</summary>
      <div className={s.engBody}>{children}</div>
    </details>
  );
}

export function TeamQuestion({ locale, id, children }: { locale: Locale; id?: string; children: React.ReactNode }) {
  return (
    <section id={id}>
      <h2>{t(locale, "block.teamQuestion")}</h2>
      <blockquote className={s.question}>{children}</blockquote>
    </section>
  );
}

export function FreeTierNotice({ locale }: { locale: Locale }) {
  return <p className={s.notice}>{t(locale, "block.freeTier")}</p>;
}
