"use client";

import { useEffect, useRef } from "react";

/** The lesson list: open by default (and without script); folded on phones once the page runs. */
export function RailFold({ summary, className, media = "(min-width: 60rem)", children }: {
  summary: React.ReactNode; className?: string; media?: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && !matchMedia(media).matches) ref.current.open = false;
  }, [media]);
  return (
    <details ref={ref} className={className} open>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
