import { strings, type Locale } from "./strings";

export type { Locale };

/** Look up a UI string. A missing key throws, so the build fails instead of showing a blank. */
export function t(locale: Locale, key: string): string {
  const value = strings[locale][key];
  if (value === undefined) throw new Error(`Missing ${locale} string: ${key}`);
  return value;
}

export const locales: Locale[] = ["en", "fr"];

export function hasLocale(x: string): x is Locale {
  return (locales as string[]).includes(x);
}
