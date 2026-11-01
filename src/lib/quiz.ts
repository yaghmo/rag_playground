export type Tier = "low" | "mid" | "high";

/** Under 20% is low, over 70% is high; exactly 20% and 70% sit in the middle. */
export function tier(right: number, total: number): Tier {
  const pct = (right / total) * 100;
  return pct < 20 ? "low" : pct > 70 ? "high" : "mid";
}
