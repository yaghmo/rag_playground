"use client";

import { useEffect, useId, useState } from "react";
import s from "./SavedTabs.module.css";

/**
 * Saved outputs side by side, one shown at a time behind a tab switch. The server HTML lists every panel, so
 * without script they all read stacked; once mounted, only the chosen one shows.
 */
export function SavedTabs({ tabs, label }: { tabs: { label: string; text: string }[]; label: string }) {
  const id = useId();
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);
  useEffect(() => setReady(true), []);

  const move = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    setCurrent(n);
    document.getElementById(`${id}-tab-${n}`)?.focus();
  };

  return (
    <div className={`${s.tabs} wide`}>
      {ready && (
        <div role="tablist" aria-label={label} className={s.list}>
          {tabs.map((t, i) => (
            <button
              key={t.label}
              id={`${id}-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={i === current}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={i === current ? 0 : -1}
              className={s.tab}
              onClick={() => setCurrent(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") move(i + 1);
                if (e.key === "ArrowLeft") move(i - 1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {tabs.map((t, i) => (
        <div
          key={t.label}
          id={`${id}-panel-${i}`}
          role={ready ? "tabpanel" : undefined}
          aria-labelledby={ready ? `${id}-tab-${i}` : undefined}
          hidden={ready && i !== current}
          className={s.panel}
        >
          {!ready && <p className={s.panelTitle}>{t.label}</p>}
          <pre><code>{t.text}</code></pre>
        </div>
      ))}
    </div>
  );
}
