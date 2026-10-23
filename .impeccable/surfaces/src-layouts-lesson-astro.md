---
version: 1
slug: "src-layouts-lesson-astro"
primary_target: "src/layouts/Lesson.astro"
related_targets: ["src/components"]
---

# Lesson pages

Scope: every lesson page (src/layouts/Lesson.astro and the lesson blocks). Mode: Read.
Audience: directors first, developers second (folded box). Job: understand one RAG component, see it work, leave with
a question for the team. Constraints: EN/FR, little text, every number with its sample line.

## Direction contract

THESIS: each lesson is a page of a lab notebook: the idea, the thing working, the measured result with the run that
backs it. It refuses the stock docs page where every lesson is prose and bullet lists of equal weight.

OWN-WORLD: Paper ground #f6f4ef, white reading sheet, ink #22252b, ink blue #3d5a8a only on the current lesson, links,
actions and the measured figure; surfaces separated by tone steps (#ebe7de, #e3e9f3), never hairlines or shadows.
One face, Schibsted Grotesk; IBM Plex Mono only inside real code and request JSON. Tabular numerals for every figure.

STORY: the reader learns what the component is from a toy, sees the real one run, reads what it changed in a measured
test, and takes away one question to ask the team building their assistant.

FIRST VIEWPORT: plain top bar (wordmark "RAG, measured", EN | FR). Left rail: the course as an ordered list, the
current lesson on an ink-blue tint. Centre: lesson title as h1 at display size, the one-sentence idea at statement
size under it, the first demonstration starting above the fold. Right rail "On this page" only on wide screens.

FORM: pinned by the user (layout A, a course site in the manner of promptingguide.ai), not rolled.
seed: none (direction pinned by the user)

SIGNATURE: the Finding block, set like a lab measurement: the figure large in tabular numerals on the ink-blue tint,
the plain sentence, then the sample line (questions, documents, model) always printed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
