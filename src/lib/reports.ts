import type { Locale } from "./i18n/t";

// FinanceBench's file names are upper case; these are the companies' own spellings
const COMPANIES: Record<string, string> = { PEPSICO: "PepsiCo", JPMORGAN: "JPMorgan", ULTABEAUTY: "Ulta Beauty", AMD: "AMD", "3M": "3M", AES: "AES" };
const company = (c: string) => COMPANIES[c] ?? c.charAt(0) + c.slice(1).toLowerCase();

/** "COSTCO_2021_10K#38" as a reader would say it: the company, the kind of report, its period and the page (counted from 1). */
export function reportPage(id: string, locale: Locale): string {
  const [doc, page] = id.split("#");
  const p = `page ${page}`;
  let m = doc.match(/^(.+?)_(\d{4})_10K$/);
  if (m) return locale === "fr" ? `${company(m[1])}, rapport annuel ${m[2]}, ${p}` : `${company(m[1])} ${m[2]} annual report, ${p}`;
  m = doc.match(/^(.+?)_(\d{4})Q(\d)_10Q$/);
  if (m) return locale === "fr" ? `${company(m[1])}, rapport trimestriel du T${m[3]} ${m[2]}, ${p}` : `${company(m[1])} ${m[2]} Q${m[3]} quarterly report, ${p}`;
  m = doc.match(/^(.+?)_(\d{4})Q(\d)_EARNINGS$/);
  if (m) return locale === "fr" ? `${company(m[1])}, résultats du T${m[3]} ${m[2]}, ${p}` : `${company(m[1])} ${m[2]} Q${m[3]} earnings release, ${p}`;
  m = doc.match(/^(.+?)_\d{4}_8K_dated-(\d{4}-\d{2}-\d{2})$/);
  if (m) return locale === "fr" ? `${company(m[1])}, dépôt du ${m[2]}, ${p}` : `${company(m[1])} filing of ${m[2]}, ${p}`;
  return `${doc}, ${p}`;
}
