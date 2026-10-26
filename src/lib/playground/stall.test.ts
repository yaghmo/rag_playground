import { describe, expect, it } from "vitest";
import { stallTimer, type Clock } from "./stall";

function fakeClock() {
  let now = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  let next = 0;
  const clock: Clock = {
    set: (fn, ms) => (timers.set(++next, { at: now + ms, fn }), next),
    clear: (h) => void timers.delete(h as number),
  };
  const advance = (ms: number) => {
    now += ms;
    for (const [h, t] of [...timers]) if (t.at <= now) (timers.delete(h), t.fn());
  };
  return { clock, advance };
}

describe("stallTimer", () => {
  it("fires once the download has been quiet for the whole window", () => {
    const { clock, advance } = fakeClock();
    let stalled = 0;
    const t = stallTimer(60_000, () => stalled++, clock);
    t.poke();
    advance(59_999);
    expect(stalled).toBe(0);
    advance(1);
    expect(stalled).toBe(1);
  });
  it("restarts the window on every progress event", () => {
    const { clock, advance } = fakeClock();
    let stalled = 0;
    const t = stallTimer(60_000, () => stalled++, clock);
    t.poke();
    advance(50_000);
    t.poke();
    advance(50_000);
    expect(stalled).toBe(0);
    advance(10_000);
    expect(stalled).toBe(1);
  });
  it("never fires after stop", () => {
    const { clock, advance } = fakeClock();
    let stalled = 0;
    const t = stallTimer(60_000, () => stalled++, clock);
    t.poke();
    t.stop();
    advance(120_000);
    expect(stalled).toBe(0);
  });
});
