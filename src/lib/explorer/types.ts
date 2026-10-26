/** One position of every switch of the course, in pipeline order. */
export interface Setting {
  size: 128 | 256 | 512;
  name: "on" | "off";
  embedder: "small" | "base";
  plan: "off" | "on";
  search: "keyword" | "meaning" | "hybrid";
  reorder: "none" | "type" | "rerank" | "type+rerank";
  passages: 1 | 2 | 3 | 5;
  thinking: "off" | "on";
}

export interface AnswerRun {
  setting: { key: string; passages: Setting["passages"]; thinking: Setting["thinking"] };
  run: string;
  /** One character per question, in `Grid.questions` order: "1" right, "0" wrong. */
  right: string;
}

/** public/explorer/grid.json: the right page's rank in the 5 passages, per setting and question. */
export interface Grid {
  source: string;
  keys: string[];
  questions: string[];
  /** One string per key: per question a digit, the rank of the right page in the 5 passages, 0 when not sent. */
  ranks: string[];
  /** Passages stored per index, "size|name|embedder". */
  chunks: Record<string, number>;
  answers: AnswerRun[];
}

/** public/explorer/q/<id>.json: one question's own outcome. */
export interface QuestionFile {
  id: string;
  question: string;
  reference: string;
  evidence: string[];
  /** Per key, the 5 passages sent, as "DOC#page#chunk". */
  passages: Record<string, string[]>;
  /** Keyed "size|name::DOC#page#chunk": the cut decides the text, the embedder does not. */
  snippets: Record<string, string>;
  answers: { setting: AnswerRun["setting"]; run: string; answer: string; right: boolean }[];
}
