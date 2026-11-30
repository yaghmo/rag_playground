"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { count } from "@/lib/count";

/** A reload starts at the top, unless the address names a section (#...). Back and forward keep the browser's own scroll. */
function useTopOnReload() {
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type !== "reload" || location.hash) return;
    history.scrollRestoration = "manual";
    const top = () => window.scrollTo(0, 0);
    top();
    // the browser may restore its saved position after hydration: go back to the top once the page has loaded
    if (document.readyState === "complete") requestAnimationFrame(top);
    else window.addEventListener("load", () => requestAnimationFrame(top), { once: true });
  }, []);
}

/** Motion respects the visitor's reduced-motion setting everywhere. */
export function Providers({ children }: { children: React.ReactNode }) {
  useTopOnReload();
  useEffect(() => count("visit"), []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
