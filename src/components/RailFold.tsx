"use client";

import { useEffect, useRef } from "react";

/** The lesson list: open by default (and without script); folded on phones once the page runs. */
export function RailFold({ summary, className, children }: { summary: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && !matchMedia("(min-width: 60rem)").matches) ref.current.open = false;
  }, []);
  return (
    <details ref={ref} className={className} open>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
