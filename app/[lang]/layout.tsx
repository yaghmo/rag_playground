import { notFound } from "next/navigation";
import { IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import { hasLocale, locales } from "@/lib/i18n/t";
import { Providers } from "@/components/Providers";
import "../globals.css";

const face = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-face", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--font-mono", display: "swap" }); // taste-skill-ignore: code blocks only

export const dynamicParams = false;

export const metadata = { icons: { icon: "/favicon.svg" } };

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${face.variable} ${mono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
