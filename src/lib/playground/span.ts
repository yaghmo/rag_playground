/** What in a cited passage the answer took: the figures it quotes (fact) and the words it uses around them (word). */

const STOP = new Set("the a an of to in on for and or is are was were be by with as at from that this it its which what how did does".split(" "));
const WORD = /[\p{L}]{3,}/gu;
// a figure: an optional currency sign, thousands commas, decimals, an optional %. Not the 3 of "3M", not a digit inside a name.
const FIGURE = /(?<![\p{L}\d.,\[])(?:[$€£]\s?)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?(?![\p{L}\d])/gu;
const UNIT = /^\s?(?:thousand|million|billion|trillion)\b/i;
const key = (s: string) => s.replace(/[^\d.]/g, "");
const isYear = (s: string) => /^(?:19|20)\d{2}$/.test(key(s)); // a year says when, not what: it is never a fact
const norm = (w: string) => w.toLowerCase();

export type Range = [number, number];
export interface Highlight { facts: Range[]; words: Range[] }
export interface Segment { text: string; kind: "plain" | "word" | "fact" }

const figures = (text: string) => [...text.matchAll(FIGURE)].filter((m) => !isYear(m[0])).map((m) => ({ a: m.index, b: m.index + m[0].length, key: key(m[0]) }));

/** The answer's own sentences that cite [n], citation marks removed. */
function claims(answer: string, n: number): string {
  return answer.split(/(?<=[.!?])\s+/).filter((s) => s.includes(`[${n}]`)).join(" ").replace(/\[\d+\]/g, " ");
}

/** Ranges in `passage`: the figures the answer quotes that it holds, and the answer's words on the lines that hold them. Null when nothing matches. */
export function answerHighlight(passage: string, answer: string, n: number): Highlight | null {
  const claim = claims(answer, n);
  const wantFacts = new Set(figures(claim).map((f) => f.key));
  const wantWords = new Set([...claim.matchAll(WORD)].map((m) => norm(m[0])).filter((w) => !STOP.has(w)));
  const lines = [...passage.matchAll(/[^\n]+/g)];

  let evidence = wantFacts.size ? lines.filter((l) => figures(l[0]).some((f) => wantFacts.has(f.key))) : [];
  if (!evidence.length) { // no figure to hold on to: the one line that shares the most words with the claim
    let best: { l: RegExpExecArray; score: number } | null = null;
    for (const l of lines) {
      const shared = new Set([...l[0].matchAll(WORD)].map((m) => norm(m[0])).filter((w) => wantWords.has(w))).size;
      const score = shared / Math.sqrt(l[0].length);
      if (shared >= 2 && score > (best?.score ?? 0)) best = { l, score };
    }
    evidence = best ? [best.l] : [];
  }
  if (!evidence.length) return null;

  const out: Highlight = { facts: [], words: [] };
  for (const l of evidence) {
    for (const f of figures(l[0])) if (wantFacts.has(f.key)) out.facts.push([l.index + f.a, l.index + f.b]);
    for (const m of l[0].matchAll(WORD)) if (wantWords.has(norm(m[0]))) out.words.push([l.index + m.index, l.index + m.index + m[0].length]);
  }
  return out.facts.length || out.words.length ? out : null;
}

/** The text cut into runs in order, covering all of it; where ranges overlap the first one wins. */
export function segments(text: string, h: Highlight | null): Segment[] {
  if (!h) return [{ text, kind: "plain" }];
  const marks = [...h.facts.map((r) => ({ r, kind: "fact" as const })), ...h.words.map((r) => ({ r, kind: "word" as const }))].sort((x, y) => x.r[0] - y.r[0]);
  const out: Segment[] = [];
  const push = (t: string, kind: Segment["kind"]) => { if (t) out.push({ text: t, kind }); };
  let at = 0;
  for (const { r: [a, b], kind } of marks) {
    if (a < at) continue;
    push(text.slice(at, a), "plain");
    push(text.slice(a, b), kind);
    at = b;
  }
  push(text.slice(at), "plain");
  return out;
}

/**
 * The figures an answer states, with their unit ("$5,363 million"): what the reader should see at a glance. Years are left out.
 * While the answer is still arriving (`settled` false) a figure that touches the end may be cut short, so it waits for its next character.
 */
export function answerFacts(text: string, settled = true): Highlight {
  const facts = [...text.matchAll(FIGURE)].filter((m) => !isYear(m[0])).map((m): Range => {
    const end = m.index + m[0].length;
    return [m.index, end + (UNIT.exec(text.slice(end))?.[0].length ?? 0)];
  }).filter(([, end]) => settled || end < text.length);
  return { facts, words: [] };
}
