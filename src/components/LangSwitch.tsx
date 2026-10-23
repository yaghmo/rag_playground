import Link from "next/link";
import { locales, t, type Locale } from "@/lib/i18n/t";
import s from "./LangSwitch.module.css";

/** Links to the same page in each language. `path` has no locale and no leading slash. */
export function LangSwitch({ locale, path }: { locale: Locale; path: string }) {
  return (
    <nav className={s.lang} aria-label={t(locale, "nav.language")}>
      {locales.map((l) => (
        <Link key={l} href={`/${l}${path ? `/${path}` : ""}`} hrefLang={l} lang={l} aria-current={l === locale ? "true" : undefined}>
          {l.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
