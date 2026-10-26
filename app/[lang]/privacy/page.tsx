import type { Metadata } from "next";
import Link from "next/link";
import { t, type Locale } from "@/lib/i18n/t";
import { privacy, type Section } from "@/lib/privacy.content";
import { LangSwitch } from "@/components/LangSwitch";
import { Reveal } from "@/components/Reveal";
import s from "./privacy.module.css";

type Params = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${privacy[lang].title} · ${t(lang, "site.title")}`, description: privacy[lang].description };
}

const EMAIL = /([\w.+-]+@[\w-]+\.[\w.]+[\w])/;

/** A paragraph, with any email address in it made a link. */
function Para({ text }: { text: string }) {
  return <p data-reveal>{text.split(EMAIL).map((part, i) => (i % 2 ? <a key={i} href={`mailto:${part}`}>{part}</a> : part))}</p>;
}

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function Privacy({ params }: Params) {
  const { lang } = await params;
  const c = privacy[lang];
  const sections: Section[] = [c.logged, c.never, c.howLong, c.others, c.contact];
  return (
    <>
      <header className={s.bar}>
        <Link className={s.wordmark} href={`/${lang}`}>{t(lang, "site.title")}</Link>
        <LangSwitch locale={lang} path="privacy" />
      </header>
      <Reveal className={s.page}>
        <div className={s.sheet}>
          <h1 className="rise">{c.title}</h1>
          <p className={`${s.lead} rise`} style={rise(1)}>{c.lead}</p>
          {sections.map((sec, n) => (
            <section key={sec.title} className={s.row}>
              {/* the first two sit on the first screen: they rise on load; the rest rise as they enter */}
              <h2 {...(n < 2 ? { className: "rise", style: rise(2 + n) } : { "data-reveal": true })}>{sec.title}</h2>
              <div>{sec.text.map((p) => <Para key={p} text={p} />)}</div>
            </section>
          ))}
        </div>
      </Reveal>
    </>
  );
}
