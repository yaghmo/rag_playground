import type { FlowEdge, FlowLayout } from "@/components/FlowDiagram";

/** Boxes in a row on a wide screen and a column on a phone, each step drawing in turn: most lessons' flows. */
export function line(keys: string[]): { wide: FlowLayout; tall: FlowLayout; edges: FlowEdge[] } {
  const n = keys.length;
  const gap = 56, w = Math.floor((868 - 20 - gap * (n - 1)) / n);
  const wide: FlowLayout = {
    view: [868, 100],
    boxes: Object.fromEntries(keys.map((k, i) => [k, [10 + i * (w + gap), 20, w]])),
    paths: keys.slice(1).map((_, i) => `M${10 + i * (w + gap) + w} 50 H${10 + (i + 1) * (w + gap) - 2}`),
  };
  const tall: FlowLayout = {
    view: [340, 100 * n - 20],
    boxes: Object.fromEntries(keys.map((k, i) => [k, [80, 10 + i * 100, 180]])),
    paths: keys.slice(1).map((_, i) => `M170 ${70 + i * 100} V${108 + i * 100}`),
  };
  return { wide, tall, edges: keys.slice(1).map((_, i) => ({ step: i })) };
}
