import type { Metadata } from "next";
import Link from "next/link";
import { t, type Locale } from "@/lib/i18n/t";
import { lessons } from "@/lib/registry";
import { LangSwitch } from "@/components/LangSwitch";
import { Reveal } from "@/components/Reveal";
import s from "./home.module.css";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: t(lang, "site.title"), description: t(lang, "site.tagline") };
}

export default async function Home({ params }: Params) {
  const { lang } = await params;
  return (
    <>
      <header className={s.bar}>
        <span className={s.wordmark}>{t(lang, "site.title")}</span>
        <LangSwitch locale={lang} path="" />
      </header>
      <Reveal className={s.main}>
        <div className={s.intro}>
          <h1 className="rise">{t(lang, "site.title")}</h1>
          <p className={`${s.tagline} rise`} style={{ "--i": 1 } as React.CSSProperties}>{t(lang, "site.tagline")}</p>
        </div>
        <section className={s.course}>
          <h2 className="rise" style={{ "--i": 2 } as React.CSSProperties}>{t(lang, "nav.lessons")}</h2>
          <ol>
          {lessons.map((l, i) => (
            <li key={l.slug} className="rise" style={{ "--i": 3 + i } as React.CSSProperties}>
              {l.ready ? (
                <Link href={`/${lang}/lessons/${l.slug}`}>{t(lang, l.titleKey)}</Link>
              ) : (
                <span>{t(lang, l.titleKey)} <em>{t(lang, "nav.soon")}</em></span>
              )}
            </li>
          ))}
          </ol>
        </section>
      </Reveal>
    </>
  );
}
