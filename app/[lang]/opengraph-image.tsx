import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { hasLocale, locales, t, type Locale } from "@/lib/i18n/t";
import { home } from "@/lib/home.content";

// The card LinkedIn and X show for any page of the site; built once per language at build time.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "RAG, measured";

export const generateStaticParams = () => locales.map((lang) => ({ lang }));

const font = (weight: number) => readFile(join(process.cwd(), `app/[lang]/og/SchibstedGrotesk-${weight}.ttf`));

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang: Locale = hasLocale(raw) ? raw : "en";
  const [medium, bold] = await Promise.all([font(500), font(700)]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#f6f4ef", color: "#22252b", fontFamily: "Schibsted Grotesk" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px" }}>
          <div style={{ fontSize: 132, fontWeight: 700, lineHeight: 0.92, letterSpacing: "-0.04em" }}>{t(lang, "site.title")}</div>
          <div style={{ marginTop: 40, fontSize: 40, fontWeight: 500, lineHeight: 1.25, maxWidth: 1040 }}>{t(lang, "site.tagline")}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", height: 120, padding: "0 80px", background: "#3d5a8a", color: "#ffffff", fontSize: 25, fontWeight: 500 }}>
          {home[lang].proof}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Schibsted Grotesk", data: medium, weight: 500 }, { name: "Schibsted Grotesk", data: bold, weight: 700 }] },
  );
}
