import type { Locale } from "@/lib/i18n/t";
import { reportPage } from "@/lib/reports";
import s from "./SearchResults.module.css";

interface ModeResult { rank: number | null; top: string[] }
export interface SavedQuestion { id: string; question: string; evidence: string[]; modes: Record<string, ModeResult> }

/** One saved question searched three ways, as a table: each search's first three pages, the right one marked. */
export function SearchResults({ q, modes, names, columns, note, rankFound, rankMissing, locale }: {
  q: SavedQuestion; modes: readonly string[]; names: Record<string, string>; columns: [string, string, string];
  note: string; rankFound: string; rankMissing: string; locale: Locale;
}) {
  return (
    <figure className={`${s.q} wide`}>
      <blockquote className={s.question} lang="en">{q.question}</blockquote>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {modes.map((m) => {
              const r = q.modes[m];
              return (
                <tr key={m}>
                  <th scope="row">{names[m]}</th>
                  <td>
                    <ol className={s.pages}>
                      {r.top.map((p, i) => (
                        <li key={`${p}-${i}`} className={q.evidence.includes(p) ? s.right : undefined}>{reportPage(p, locale)}</li>
                      ))}
                    </ol>
                  </td>
                  <td className={r.rank ? s.found : s.missing}>{r.rank ? rankFound.replace("{n}", String(r.rank)) : rankMissing}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className={s.note}>{note}</figcaption>
    </figure>
  );
}
