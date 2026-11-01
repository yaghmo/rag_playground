import { describe, it, expect } from "vitest";
import { lessons, neighbours, type Lesson } from "./registry";

const ready = (slugs: string[]): Lesson[] => lessons.map((l) => ({ ...l, ready: slugs.includes(l.slug) }));

describe("registry", () => {
  it("lists the course in the spec's order", () => {
    expect(lessons.map((l) => l.slug)).toEqual([
      "what-is-rag", "documents", "chunks", "embeddings", "search",
      "query", "reranking", "answer", "measure", "compare", "quiz", "playground",
    ]);
  });

  it("has every lesson out, the playground last", () => {
    expect(lessons.filter((l) => !l.ready)).toEqual([]);
    expect(neighbours("compare")).toEqual({ prev: lessons[8], next: lessons[10] });
    expect(neighbours("playground")).toEqual({ prev: lessons[10] });
  });

  it("has no neighbours when only one lesson is ready", () => {
    expect(neighbours("embeddings", ready(["embeddings"]))).toEqual({});
  });

  it("skips lessons that are not ready", () => {
    const n = neighbours("embeddings", ready(["chunks", "embeddings", "search"]));
    expect(n.prev?.slug).toBe("chunks");
    expect(n.next?.slug).toBe("search");
  });

  it("jumps over a gap of unready lessons", () => {
    const n = neighbours("embeddings", ready(["what-is-rag", "embeddings", "measure"]));
    expect(n.prev?.slug).toBe("what-is-rag");
    expect(n.next?.slug).toBe("measure");
  });

  it("every lesson title has an en and fr string", async () => {
    const { t } = await import("./i18n/t");
    for (const l of lessons) {
      expect(t("en", l.titleKey)).toBeTruthy();
      expect(t("fr", l.titleKey)).toBeTruthy();
    }
  });
});
