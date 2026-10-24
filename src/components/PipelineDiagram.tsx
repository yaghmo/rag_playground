import { FlowDiagram, type FlowEdge, type FlowLayout } from "./FlowDiagram";

export interface PipelineLabels {
  passage: string; passageNote: string; question: string; questionNote: string;
  embedder: string; embedderNote: string; numbers: string; numbersNote: string;
  index: string; indexNote: string; distance: string; distanceNote: string;
  closest: string; closestNote: string;
}

// The flow checked with archify: passage and question each get their own numbers; the question's are compared
// with the stored ones. Edges in drawing order, with the step they appear in.
const edges: FlowEdge[] = [
  { step: 0 }, { step: 0 }, // passage, question -> embedder
  { step: 1 }, { step: 1 }, // embedder -> numbers
  { step: 2 }, { step: 2 }, // numbers -> index, distance
  { step: 3, dashed: true }, // index -> distance
  { step: 4 }, // distance -> closest
];

const wide: FlowLayout = {
  view: [868, 260],
  boxes: {
    passage: [10, 20, 136], question: [10, 180, 136], embedder: [188, 100, 136], pnums: [366, 20, 136],
    qnums: [366, 180, 136], index: [544, 20, 136], distance: [544, 180, 136], closest: [722, 180, 136],
  },
  paths: [
    "M146 50 C167 50 167 120 186 120", "M146 210 C167 210 167 140 186 140",
    "M324 120 C345 120 345 50 364 50", "M324 140 C345 140 345 210 364 210",
    "M502 50 H542", "M502 210 H542",
    "M612 80 V178",
    "M680 210 H720",
  ],
};

const tall: FlowLayout = {
  view: [340, 480],
  boxes: {
    passage: [10, 10, 140], question: [190, 10, 140], embedder: [10, 110, 320], pnums: [10, 210, 140],
    qnums: [190, 210, 140], index: [10, 310, 140], distance: [190, 310, 140], closest: [190, 410, 140],
  },
  paths: [
    "M80 70 V108", "M260 70 V108",
    "M80 170 V208", "M260 170 V208",
    "M80 270 V308", "M260 270 V308",
    "M150 340 H188",
    "M260 370 V408",
  ],
};

/** Lesson 3's embedding flow: passage and question each get their own numbers, then the closest are found. */
export function PipelineDiagram({ labels: l, title }: { labels: PipelineLabels; title: string }) {
  const labels: Record<string, [string, string]> = {
    passage: [l.passage, l.passageNote], question: [l.question, l.questionNote], embedder: [l.embedder, l.embedderNote],
    pnums: [l.numbers, l.numbersNote], qnums: [l.numbers, l.numbersNote], index: [l.index, l.indexNote],
    distance: [l.distance, l.distanceNote], closest: [l.closest, l.closestNote],
  };
  return <FlowDiagram wide={wide} tall={tall} labels={labels} edges={edges} hot="embedder" title={title} />;
}
