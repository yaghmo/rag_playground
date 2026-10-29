"use client";

import { useEffect, useState } from "react";
import { pageView, type PageView } from "@/lib/playground/view";
import s from "./Notebook.module.css";

const WIDTH = 420; // CSS pixels; the picture shrinks to its box on a narrow screen

/** The cited page of the visitor's file with the passage's lines highlighted. Draws nothing if the passage cannot be placed. */
export function PassageView({ file, page, text, alt }: { file: File; page: number; text: string; alt: string }) {
  const [view, setView] = useState<PageView | null>(null);
  useEffect(() => {
    let url = "";
    let live = true;
    pageView(file, page, text, WIDTH).then((v) => {
      if (!v) return;
      url = v.url;
      if (live) setView(v);
      else URL.revokeObjectURL(url);
    });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [file, page, text]);
  if (!view) return null;
  return (
    <div className={s.pageView} style={{ aspectRatio: `${view.width} / ${view.height}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL of the visitor's own page */}
      <img src={view.url} alt={alt} />
      {view.boxes.map((b, i) => (
        <span key={i} aria-hidden="true" className={s.hlBox}
          style={{ left: `${(b.x / view.width) * 100}%`, top: `${(b.y / view.height) * 100}%`, width: `${(b.w / view.width) * 100}%`, height: `${(b.h / view.height) * 100}%` }} />
      ))}
    </div>
  );
}
