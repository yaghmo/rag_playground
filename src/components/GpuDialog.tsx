"use client";

import { useEffect, useRef } from "react";
import type { Copy } from "./Notebook";
import s from "./Notebook.module.css";

/** A modal that says the browser is on the weak Intel chip and how to switch to the graphics card. The native dialog traps focus and closes on Esc. */
export function GpuDialog({ c, open, onProceed, onClose }: { c: Copy; open: boolean; onProceed: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={s.gpuDialog} onClose={onClose} aria-labelledby="gpu-dialog-title">
      <h3 id="gpu-dialog-title">{c.granite.gpuDialog.title}</h3>
      <p>{c.granite.gpuDialog.body}</p>
      <ol>{c.granite.gpuTip.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
      <div className={s.dialogActions}>
        <button type="button" className={s.secondary} onClick={() => { ref.current?.close(); onClose(); onProceed(); }}>{c.granite.gpuDialog.proceed}</button>
        <form method="dialog"><button type="submit" className={s.secondary}>{c.granite.gpuDialog.cancel}</button></form>
      </div>
    </dialog>
  );
}
