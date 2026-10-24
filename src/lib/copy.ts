// a number like 0.473 that is not part of a name or setting (bge-small-en-v1.5, hybrid@0.1)
const POINT_DECIMAL = /(?<![\w@.-])\d+\.\d+/;

/** Problems in a lesson's EN/FR copy: blanks, point decimals in French, French lines left in English. */
export function checkLessonCopy(en: unknown, fr: unknown, path = ""): string[] {
  if (typeof fr === "string") {
    const at = `fr${path}`;
    if (!fr.trim()) return [`${at} is empty`];
    const decimal = fr.match(POINT_DECIMAL);
    if (decimal) return [`${at} has a point decimal: ${decimal[0]}`];
    if (fr === en && fr.split(/\s+/).length > 3) return [`${at} is still English: ${fr}`];
    return [];
  }
  if (fr && typeof fr === "object") {
    return Object.entries(fr).flatMap(([k, v]) => checkLessonCopy((en as Record<string, unknown> | undefined)?.[k], v, `${path}.${k}`));
  }
  return [];
}
