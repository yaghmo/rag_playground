/** Finding a passage among a PDF page's text items, and where those items sit on the page. */
import type { TextItem } from "./read";

export interface Box { x: number; y: number; w: number; h: number }

const ANCHOR = 40; // characters of the passage's start and end that are matched

/**
 * The inclusive range of items that hold `passage`, comparing with all whitespace removed (the cutter and the
 * text layer break lines differently). If the passage's end is not found it marks where its start runs to.
 */
export function locate(items: TextItem[], passage: string): [number, number] | null {
  let flat = "";
  const owner: number[] = []; // flat[i] came from items[owner[i]]
  items.forEach((it, n) => {
    for (const ch of (it.str ?? "").replace(/\s+/g, "")) {
      flat += ch;
      owner.push(n);
    }
  });
  const want = passage.replace(/\s+/g, "");
  if (!want) return null;
  const head = want.slice(0, ANCHOR);
  const start = flat.indexOf(head);
  if (start < 0) return null;
  const tail = want.slice(-ANCHOR);
  const at = flat.indexOf(tail, start);
  const last = at < 0 ? start + head.length - 1 : at + tail.length - 1;
  return [owner[start], owner[last]];
}

/** One box per positioned item in `range`, in pixels from the top left of a page drawn at `viewport.scale`. */
export function boxes(items: TextItem[], range: [number, number], viewport: { scale: number; height: number }): Box[] {
  return items.slice(range[0], range[1] + 1).flatMap((it) => {
    if (!it.transform) return [];
    const h = (it.height ?? Math.abs(it.transform[3])) * viewport.scale;
    return [{ x: it.transform[4] * viewport.scale, y: viewport.height - it.transform[5] * viewport.scale - h, w: (it.width ?? 0) * viewport.scale, h }];
  });
}
