"use client";

import { useState } from "react";
import { motion } from "motion/react";
import type { Reason } from "@/lib/demo";
import { runRewrite, type RewriteResponse, type Turn } from "@/lib/rewrite";
import example from "@/lib/rewrite-example.json";
import f from "./EmbedDemo.module.css";
import s from "./RewriteDemo.module.css";

export interface RewriteDemoLabels {
  conversationLabel: string; you: string; assistant: string; inputLabel: string; run: string; running: string;
  ownKey: string; ownKeyHint: string; statusExample: string; statusLive: string; statusOwn: string;
  query: string; hints: string; reasons: Record<Reason, string>;
}

const saved = example as unknown as RewriteResponse & { history: Turn[]; followUp: string };

/** The planner on a real conversation: the visitor edits the follow-up, Gemini writes the searches. */
export function RewriteDemo({ labels, freeTier }: { labels: RewriteDemoLabels; freeTier: string }) {
  const [followUp, setFollowUp] = useState(saved.followUp);
  const [ownKey, setOwnKey] = useState("");
  const [data, setData] = useState<RewriteResponse>(saved);
  const [status, setStatus] = useState(labels.statusExample);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [run, setRun] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(labels.running);
    const result = await runRewrite(saved.history, followUp, { fetch: window.fetch.bind(window), ownKey });
    setData(result.kind === "live" ? result.data : saved);
    setStatus(result.kind === "live" ? (result.data.source === "own" ? labels.statusOwn : labels.statusLive) : labels.reasons[result.reason]);
    setLive(result.kind === "live");
    setRun((r) => r + 1);
    setBusy(false);
  }

  return (
    <div className={`${f.demo} wide`} aria-busy={busy} data-ui>
      <p className={f.label}>{labels.conversationLabel}</p>
      <ol className={s.turns} lang="en">
        {saved.history.map((t, i) => (
          <li key={i} className={t.role === "user" ? s.user : s.assistant}>
            <span className={s.role} lang="">{t.role === "user" ? labels.you : labels.assistant}</span>
            {t.content}
          </li>
        ))}
      </ol>

      <form onSubmit={submit}>
        <label htmlFor="rewrite-follow-up" className={f.label}>{labels.inputLabel}</label>
        <div className={f.row}>
          <input id="rewrite-follow-up" type="text" maxLength={600} value={followUp} onChange={(e) => setFollowUp(e.target.value)} autoComplete="off" />
          <motion.button type="submit" disabled={busy} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>{labels.run}</motion.button>
        </div>
        <details className={f.own}>
          <summary>{labels.ownKey}</summary>
          <label htmlFor="rewrite-key" className="visually-hidden">{labels.ownKey}</label>
          <input id="rewrite-key" type="password" autoComplete="new-password" spellCheck={false} placeholder="AIza..." value={ownKey} onChange={(e) => setOwnKey(e.target.value)} />
          <p className={f.hint}>{labels.ownKeyHint}</p>
        </details>
        <p className={f.notice}>{freeTier}</p>
      </form>

      <p className={`${f.status} ${live ? f.live : ""}`} role="status" aria-live="polite">{status}</p>

      {/* the model's words are shown as text nodes only, never as markup */}
      <div className={s.searches}>
        {data.searches.map((q, i) => (
          <motion.dl
            key={`${run}-${i}`}
            className={s.search}
            initial={run ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] } }}
          >
            <dt>{labels.query}</dt>
            <dd className={s.query}>{q.query}</dd>
            {q.hints && <><dt>{labels.hints}</dt><dd>{q.hints}</dd></>}
          </motion.dl>
        ))}
      </div>
    </div>
  );
}
