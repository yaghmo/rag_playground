import Link from "next/link";
import { t, type Locale } from "@/lib/i18n/t";
import { REPO_URL } from "@/lib/i18n/strings";
import { lessons, neighbours } from "@/lib/registry";
import { LangSwitch } from "./LangSwitch";
import { RailFold } from "./RailFold";
import { Reveal } from "./Reveal";
import { TocSpy } from "./TocSpy";
import s from "./LessonLayout.module.css";

interface Props {
  locale: Locale;
  slug: string;
  lead: string;
  toc: { id: string; label: string }[];
  children: React.ReactNode;
}

export function LessonLayout({ locale, slug, lead, toc, children }: Props) {
  const lesson = lessons.find((l) => l.slug === slug);
  if (!lesson) throw new Error(`Unknown lesson: ${slug}`);
  const { prev, next } = neighbours(slug);
  const href = (x: string) => `/${locale}/lessons/${x}`;
  return (
    <>
      <header className={s.bar}>
        <Link className={s.wordmark} href={`/${locale}`}>{t(locale, "site.title")}</Link>
        <LangSwitch locale={locale} path={`lessons/${slug}`} />
      </header>
      <div className={s.shell}>
        <nav className={s.rail} aria-label={t(locale, "nav.lessons")}>
          <RailFold summary={t(locale, "nav.lessons")} className={s.fold}>
            <ol className={s.course}>
              {lessons.map((l) => {
                const current = l.slug === slug;
                return (
                  <li key={l.slug} className={current ? s.current : !l.ready ? s.soon : undefined}>
                    {l.ready || current ? (
                      <Link href={href(l.slug)} aria-current={current ? "page" : undefined}>
                        <span className={s.n}>{l.n}</span><span>{t(locale, l.titleKey)}</span>
                      </Link>
                    ) : (
                      <span><span className={s.n}>{l.n}</span><span>{t(locale, l.titleKey)} <em>{t(locale, "nav.soon")}</em></span></span>
                    )}
                  </li>
                );
              })}
            </ol>
          </RailFold>
        </nav>

        <Reveal className={s.sheet}>
          <h1 className="rise">{t(locale, lesson.titleKey)}</h1>
          <p className={`${s.lead} rise`} style={{ "--i": 1 } as React.CSSProperties}>{lead}</p>
          {children}
          {!prev && !next && (
            <nav className={s.pager} aria-label={t(locale, "nav.lessons")}>
              <Link href={`/${locale}`}><span>{t(locale, "nav.lessons")}</span>{t(locale, "site.title")}</Link>
            </nav>
          )}
          {(prev || next) && (
            <nav className={s.pager} aria-label={`${t(locale, "nav.prev")} / ${t(locale, "nav.next")}`}>
              {prev ? <Link rel="prev" href={href(prev.slug)}><span>{t(locale, "nav.prev")}</span>{t(locale, prev.titleKey)}</Link> : <span />}
              {next && <Link rel="next" className={s.next} href={href(next.slug)}><span>{t(locale, "nav.next")}</span>{t(locale, next.titleKey)}</Link>}
            </nav>
          )}
        </Reveal>

        <aside className={s.toc} aria-label={t(locale, "nav.onThisPage")}>
          <p className={s.tocTitle}>{t(locale, "nav.onThisPage")}</p>
          <TocSpy items={toc} />
        </aside>

        <p className={s.legal}>{t(locale, "footer.by")} <a href="https://www.linkedin.com/in/belmir-yaghmoracen">Yaghmoracen Belmir</a> · <a href={REPO_URL}>{t(locale, "footer.source")}</a> · <Link href={`/${locale}/privacy`}>{t(locale, "footer.privacy")}</Link></p>
      </div>
    </>
  );
}
