/** The cited page of the visitor's PDF as a picture, with the cited passage's text boxes on it (browser reading only). */
import { boxes, locate, type Box } from "./locate";
import { openPdf } from "./read";

export interface PageView { url: string; width: number; height: number; boxes: Box[] }

const SHARPNESS = 2; // the picture is drawn at twice the CSS size so it stays sharp on dense screens

/** Null when the passage cannot be placed on the page, or the page cannot be drawn; it never rejects. */
export async function pageView(file: File, pageNo: number, passage: string, cssWidth: number): Promise<PageView | null> {
  let doc: Awaited<ReturnType<typeof openPdf>> | undefined;
  try {
    doc = await openPdf(file);
    const page = await doc.getPage(pageNo);
    const { items } = await page.getTextContent();
    const range = locate(items, passage);
    if (!range) return null;
    const base = page.getViewport({ scale: 1 });
    const scale = cssWidth / base.width;
    const canvas = document.createElement("canvas");
    const drawn = page.getViewport({ scale: scale * SHARPNESS });
    canvas.width = Math.floor(drawn.width);
    canvas.height = Math.floor(drawn.height);
    await page.render({ canvasContext: canvas.getContext("2d")!, viewport: drawn }).promise;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    page.cleanup();
    if (!blob) return null;
    const height = base.height * scale;
    return { url: URL.createObjectURL(blob), width: cssWidth, height, boxes: boxes(items, range, { scale, height }) };
  } catch {
    return null;
  } finally {
    await doc?.destroy().catch(() => {});
  }
}
