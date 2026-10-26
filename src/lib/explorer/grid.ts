import type { AnswerRun, Grid, QuestionFile, Setting } from "./types";

/** Pipeline order: a tie between two nearest settings keeps the early stages and changes the late ones. */
const ORDER: (keyof Setting)[] = ["size", "name", "embedder", "plan", "search", "reorder", "passages", "thinking"];

/** The course's best measured setting (lesson 6: page type then reranker, 3 passages). */
export const DEFAULT: Setting = {
  size: 256, name: "on", embedder: "small", plan: "on", search: "hybrid", reorder: "type+rerank", passages: 3, thinking: "off",
};

/** The six switches that change the passages, as the grid keys them. */
export function keyOf(s: Setting): string {
  return [s.size, s.name, s.embedder, s.plan, s.search, s.reorder].join("|");
}

function settingOf(run: AnswerRun["setting"]): Setting {
  const [size, name, embedder, plan, search, reorder] = run.key.split("|");
  return {
    size: Number(size) as Setting["size"], name, embedder, plan, search, reorder,
    passages: run.passages, thinking: run.thinking,
  } as Setting;
}

function ranksOf(grid: Grid, s: Setting): string {
  const i = grid.keys.indexOf(keyOf(s));
  if (i < 0) throw new Error(`no grid row for ${keyOf(s)}`);
  return grid.ranks[i];
}

/** Questions whose right page is among the passages sent. */
export function found(grid: Grid, s: Setting): number {
  return [...ranksOf(grid, s)].filter((r) => r !== "0" && Number(r) <= s.passages).length;
}

/** One question's rank of the right page among the passages sent, 0 when it was not sent. */
export function foundFor(grid: Grid, s: Setting, questionIndex: number): number {
  const r = Number(ranksOf(grid, s)[questionIndex]);
  return r <= s.passages ? r : 0;
}

type Answers =
  | { measured: true; right: number; run: string }
  | { measured: false; nearest: Setting; right: number; run: string };

/** Right answers for this setting, or for the nearest setting an answer run measured. */
export function answers(grid: Grid, s: Setting): Answers {
  const count = (a: AnswerRun) => [...a.right].filter((c) => c === "1").length;
  const exact = grid.answers.find((a) => a.setting.key === keyOf(s) && a.setting.passages === s.passages && a.setting.thinking === s.thinking);
  if (exact) return { measured: true, right: count(exact), run: exact.run };
  // fewest switches different; on a tie, the one whose first difference comes latest in the pipeline
  const diff = (o: Setting) => ORDER.filter((k) => o[k] !== s[k]);
  const rank = (o: Setting) => { const d = diff(o); return [d.length, -ORDER.indexOf(d[0])]; };
  let best: { a: AnswerRun; o: Setting } | undefined;
  for (const a of grid.answers) {
    const o = settingOf(a.setting);
    if (!best) { best = { a, o }; continue; }
    const [n, e] = rank(o), [bn, be] = rank(best.o);
    if (n < bn || (n === bn && e < be)) best = { a, o };
  }
  if (!best) throw new Error("no answer run in the grid");
  return { measured: false, nearest: best.o, right: count(best.a), run: best.a.run };
}

/** Switches whose position changes nothing for this setting, so the page can say why the figure did not move. */
export function unusedSwitches(s: Setting): (keyof Setting)[] {
  const out: (keyof Setting)[] = [];
  if (s.search === "keyword") out.push("embedder");
  // the page type rule looks for the statements the plan's hints name: with the plan off there are none
  if (s.plan === "off" && (s.reorder === "type" || s.reorder === "type+rerank")) out.push("reorder");
  return out;
}

/** From one figure to the next, out of 150: under 3 questions is "the same" (the site's rule for findings). */
export function compare(before: number, after: number): "same" | "up" | "down" {
  if (Math.abs(after - before) < 3) return "same";
  return after > before ? "up" : "down";
}

/** Wraps loads so that one started before a newer one resolves to "stale". */
export function latest<T>(): (p: Promise<T>) => Promise<T | "stale"> {
  let n = 0;
  return (p) => {
    const mine = ++n;
    // a failure is stale too once a newer load started, so it never replaces the newer question
    return p.then((v) => (mine === n ? v : "stale"), (e) => { if (mine !== n) return "stale"; throw e; });
  };
}

// per fetch function, so a test's fake fetch never reads another test's cache
const cache = new WeakMap<typeof fetch, Map<string, Promise<unknown>>>();

function load<T>(path: string, fetchFn: typeof fetch, check: (x: T) => void): Promise<T> {
  const mine = cache.get(fetchFn) ?? new Map<string, Promise<unknown>>();
  cache.set(fetchFn, mine);
  if (!mine.has(path)) {
    const p = fetchFn(path).then(async (res) => {
      if (!res.ok) throw new Error(`could not load ${path}`);
      const data = (await res.json()) as T;
      check(data);
      return data;
    });
    p.catch(() => mine.delete(path)); // a failed load is tried again next time
    mine.set(path, p);
  }
  return mine.get(path) as Promise<T>;
}

/** The grid as it is, or an error when its rows do not line up (the page reads it at build, so a bad export fails the build). */
export function checkGrid(g: Grid): Grid {
  const n = g.questions.length;
  if (g.ranks.length !== g.keys.length || g.ranks.some((r) => r.length !== n) || g.answers.some((a) => a.right.length !== n)) {
    throw new Error("explorer files do not match");
  }
  return g;
}

export function loadQuestion(id: string, fetchFn: typeof fetch): Promise<QuestionFile> {
  return load<QuestionFile>(`/explorer/q/${encodeURIComponent(id)}.json`, fetchFn, () => {});
}
