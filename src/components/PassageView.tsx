"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { pageView, type PageView } from "@/lib/playground/view";
import s from "./Notebook.module.css";

const WIDTH = 880; // CSS pixels the page is drawn at: the zoom shows it this big, the thumbnail shrinks it to its box

/** The cited page of the visitor's file with the passage's lines highlighted; a click pops it out large enough to read. Draws nothing if the passage cannot be placed. */
export function PassageView({ file, page, text, alt }: { file: File; page: number; text: string; alt: string }) {
  const [view, setView] = useState<PageView | null>(null);
  const [zoom, setZoom] = useState(false);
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
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);
  if (!view) return null;
  const picture = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL of the visitor's own page */}
      <img src={view.url} alt={alt} />
      {view.boxes.map((b, i) => (
        <span key={i} aria-hidden="true" className={s.hlBox}
          style={{ left: `${(b.x / view.width) * 100}%`, top: `${(b.y / view.height) * 100}%`, width: `${(b.w / view.width) * 100}%`, height: `${(b.h / view.height) * 100}%` }} />
      ))}
    </>
  );
  return (
    <div className={s.pageView} style={{ aspectRatio: `${view.width} / ${view.height}` }} tabIndex={0} role="button" aria-label={alt} aria-expanded={zoom}
      onClick={() => setZoom(true)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setZoom(true); } }}>
      {picture}
      {/* a portal: no ancestor's transform or overflow can clip or move a fixed box; a click anywhere on it, or Esc, closes it */}
      {zoom && createPortal(
        <div className={s.pageZoom} role="dialog" aria-modal="true" aria-label={alt} onClick={(e) => { e.stopPropagation(); setZoom(false); }}>
          <div className={s.pageZoomPage} style={{ "--ratio": view.width / view.height } as React.CSSProperties}>{picture}</div>
        </div>, document.body)}
    </div>
  );
}
