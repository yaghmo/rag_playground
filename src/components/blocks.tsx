import Image from "next/image";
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

/** Options side by side, as a real table; a wide table scrolls inside its frame, never the page. */
export function Compare({ caption, columns, rows, highlight }: { caption: string; columns: string[]; rows: string[][]; highlight?: number }) {
  return (
    <figure className={`${s.compare} wide`}>
      <div className={s.scroll}>
        <table className={columns.length > 2 ? s.stack : undefined}>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r[0]} className={i === highlight ? s.hl : undefined}>
                {r.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j} data-label={columns[j]}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className={s.caption}>{caption}</figcaption>
    </figure>
  );
}

/** A saved output from a real run, with where it came from printed under it. */
export function Saved({ title, source, children }: { title: string; source?: string; children: React.ReactNode }) {
  return (
    <figure className={s.saved}>
      <figcaption className={s.savedTitle}>{title}</figcaption>
      <div className={s.savedBody}>{children}</div>
      {source && <p className={s.caption}>{source}</p>}
    </figure>
  );
}

/**
 * A cropped report page with pencil bars over the lines that matter. On a desktop with a mouse it enlarges on
 * hover or keyboard focus so the small print can be read; `zoomFrom` is the edge it grows away from.
 */
export function Shot({ src, alt, width, height, caption, marks = [], zoomFrom = "right" }: {
  src: string; alt: string; width: number; height: number; caption: string;
  marks?: { top: string; height: string }[]; zoomFrom?: "left" | "right";
}) {
  return (
    <figure className={s.shot}>
      <span className={`${s.crop} ${zoomFrom === "left" ? s.fromLeft : s.fromRight}`} tabIndex={0}>
        <span className={s.inner}>
          <Image src={src} alt={alt} width={width} height={height} sizes="(min-width: 64rem) 40rem, 90vw" />
          {marks.map((m) => <span key={m.top} className={s.mark} style={{ top: m.top, height: m.height }} />)}
        </span>
      </span>
      <figcaption className={s.caption}>{caption}</figcaption>
    </figure>
  );
}
