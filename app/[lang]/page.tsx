import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { t, type Locale } from "@/lib/i18n/t";
import { REPO_URL } from "@/lib/i18n/strings";
import { lessons } from "@/lib/registry";
import { home, pages } from "@/lib/home.content";
import { LangSwitch } from "@/components/LangSwitch";
import { Reveal } from "@/components/Reveal";
import { FourAnswers } from "@/components/FourAnswers";
import s from "./home.module.css";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: t(lang, "site.title"), description: t(lang, "site.tagline") };
}

// five text-only cover pages (no company logos), cropped to the form header
const covers = [
  { slug: "3m-2018", name: "3M, 2018" },
  { slug: "amazon-2019", name: "Amazon, 2019" },
  { slug: "netflix-2017", name: "Netflix, 2017" },
  { slug: "microsoft-2023", name: "Microsoft, 2023" },
  { slug: "jpmorgan-2022", name: "JPMorgan Chase, 2022" },
];

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function Home({ params }: Params) {
  const { lang } = await params;
  const c = home[lang];
  const first = lessons.find((l) => l.ready);
  const href = (slug: string) => `/${lang}/lessons/${slug}`;
  const lessonLinks = Object.fromEntries(
    lessons.map((l) => [l.slug, { title: t(lang, l.titleKey), ...(l.ready && { href: href(l.slug) }) }]),
  );
  const p58 = pages.p58;

  return (
    <>
      <header className={s.bar}>
        <span className={s.wordmark}>{t(lang, "site.title")}</span>
        <LangSwitch locale={lang} path="" />
      </header>

      <Reveal className={s.main}>
        <section className={s.hero}>
          <div className={s.intro}>
            <h1 className="rise">{t(lang, "site.title")}</h1>
            <p className={`${s.tagline} rise`} style={rise(1)}>{t(lang, "site.tagline")}</p>
            <p className={`${s.proof} rise`} style={rise(2)}>{c.proof}</p>
            <div className={`${s.actions} rise`} style={rise(3)}>
              {first && <Link className={s.primary} href={href(first.slug)}>{c.start}</Link>}
              <a className={s.secondary} href="#question">{c.seeQuestion}</a>
            </div>
          </div>

          <figure className={s.desk}>
            <ul className={s.covers}>
              {covers.map((cv, i) => (
                <li key={cv.slug} className="rise" style={rise(2 + i)}>
                  <Image src={`/reports/cover-${cv.slug}.webp`} alt={`${cv.name}, Form 10-K`} width={863} height={646}
                    sizes="(min-width: 64rem) 22vw, 45vw" priority={i < 2} />
                </li>
              ))}
              <li className={`${s.sheetTile} rise`} style={rise(7)}>
                <a href="#question" aria-label={c.seeQuestion}>
                  <span className={s.crop}><span className={s.inner}>
                    <Image src={p58.src} alt="" width={p58.width} height={p58.height} sizes="(min-width: 64rem) 22vw, 45vw" />
                    <span className={s.mark} style={{ top: `${100 * p58.top}%`, height: `${100 * p58.height_}%` }} /></span>
                  </span>
                </a>
              </li>
            </ul>
            <figcaption className="rise" style={rise(8)}>{c.coversCaption}</figcaption>
          </figure>
        </section>

        <section id="question" className={s.field}>
          <div className={s.fieldInner}>
            <div className={s.top}>
            <div className={s.head} data-reveal>
              <h2>{c.questionTitle}</h2>
              <p>{c.questionIntro}</p>
            </div>
            <blockquote className={s.question} data-reveal>
              <p className={s.qText} lang="en">{c.question}</p>
              <p className={s.qRef}>{c.reference}</p>
            </blockquote>
            </div>
            <div data-reveal>
              <FourAnswers rows={c.rows} lessons={lessonLinks}
                labels={{ right: c.right, wrong: c.wrong, scoreOf: c.scoreOf, lessonLink: c.lessonLink, soon: t(lang, "nav.soon"), group: c.questionTitle }} />
            </div>
            <p className={s.sample} data-reveal>{c.sample}</p>
          </div>
        </section>

        <section className={s.course} aria-labelledby="course">
          <div className={s.courseHead} data-reveal>
            <h2 id="course">{c.courseTitle}</h2>
            <p>{c.courseIntro}</p>
          </div>
          <ol className={s.route}>
            {lessons.map((l) => (
              <li key={l.slug} className={l.ready ? s.ready : undefined} data-reveal>
                {l.ready ? (
                  <Link href={href(l.slug)}>
                    <span className={s.title}>{t(lang, l.titleKey)}</span>
                    <span className={s.what}>{c.lines[l.slug]}</span>
                  </Link>
                ) : (
                  <>
                    <span className={s.title}>{t(lang, l.titleKey)} <em>{t(lang, "nav.soon")}</em></span>
                    <span className={s.what}>{c.lines[l.slug]}</span>
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      <footer className={s.foot}>
        <p className={s.name}>{t(lang, "site.title")}</p>
        <div className={s.footRow}>
          <p>{t(lang, "footer.by")} <a href="https://www.linkedin.com/in/belmir-yaghmoracen">Yaghmoracen Belmir</a></p>
          <p>{c.credit}</p>
          <a href={REPO_URL}>{t(lang, "footer.source")}</a>
          <Link href={`/${lang}/privacy`}>{t(lang, "footer.privacy")}</Link>
          <LangSwitch locale={lang} path="" />
        </div>
      </footer>
    </>
  );
}
