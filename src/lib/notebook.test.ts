import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { notebook } from "./notebook.content";

/** Every string in a copy object, with its path. */
const strings = (x: unknown, path = ""): [string, string][] =>
  typeof x === "string" ? [[path, x]]
    : x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => strings(v, `${path}.${k}`)) : [];

describe("lesson 10, the notebook", () => {
  it("passes the copy check", () => {
    expect(checkLessonCopy(notebook.en, notebook.fr)).toEqual([]);
  });

  it("says the five live states in the words the other demos use", () => {
    expect(notebook.en.states).toMatchObject({
      capped: "The free demo used its quota for today. Try again tomorrow, or use your own key.",
      window: "The site's free keys have ended. Use your own key to ask live.",
      client: "You used today's free runs. Try again tomorrow, or use your own key.",
      failed: "Gemini did not answer.",
    });
    expect(notebook.fr.states).toMatchObject({
      capped: "La démo gratuite a utilisé son quota du jour. Réessayez demain, ou utilisez votre propre clé.",
      window: "Les clés gratuites du site sont terminées. Utilisez votre propre clé pour poser la question en direct.",
      client: "Vous avez utilisé vos essais gratuits du jour. Réessayez demain, ou utilisez votre propre clé.",
      failed: "Gemini n'a pas répondu.",
    });
    // the fifth, site keys working, says nothing beyond the free-tier notice
    expect(Object.keys(notebook.en.states)).not.toContain("ok");
  });

  it("refuses a long file with the 100-page sentence", () => {
    expect(notebook.en.file.pages).toBe("Keep it to 100 pages or fewer.");
    expect(notebook.fr.file.pages).toBe("100 pages au plus.");
  });

  it("never calls Granite-Docling plain Docling", () => {
    for (const l of [notebook.en, notebook.fr]) {
      const granite = strings(l.granite);
      expect(granite.length).toBeGreaterThan(0);
      for (const [path, s] of granite) expect(s.replace(/Granite-Docling/g, ""), path).not.toMatch(/Docling/);
    }
  });

  it("states the download sizes", () => {
    expect(notebook.en.embedder.download).toMatch(/34 MB/);
    expect(notebook.fr.embedder.download).toMatch(/34 Mo/);
    expect(notebook.en.granite.download).toMatch(/211 MB/);
    expect(notebook.fr.granite.download).toMatch(/211 Mo/);
  });
});
