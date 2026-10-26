/** Fails a download that goes quiet: every poke() restarts the countdown, stop() ends it. */
export interface Clock {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realClock: Clock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export function stallTimer(ms: number, onStall: () => void, clock: Clock = realClock) {
  let handle: unknown;
  const stop = () => clock.clear(handle);
  return {
    poke() {
      stop();
      handle = clock.set(onStall, ms);
    },
    stop,
  };
}
