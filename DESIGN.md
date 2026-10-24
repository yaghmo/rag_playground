---
name: RAG, measured
description: A free course on how AI search over your documents works, and how to check it.
colors:
  paper: "#f6f4ef"
  sheet: "#ffffff"
  step: "#ebe7de"
  ink: "#22252b"
  soft: "#5d6470"
  pencil-blue: "#3d5a8a"
  pencil-blue-deep: "#2c4570"
  pencil-wash: "#e3e9f3"
typography:
  display:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
  display-home:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(3.25rem, 1.4rem + 6.4vw, 6rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.04em"
  statement:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 1.05rem + 0.8vw, 1.75rem)"
    fontWeight: 500
    lineHeight: 1.3
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  code:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875em"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "2px"
  md: "4px"
spacing:
  "1": "0.5rem"
  "2": "1rem"
  "3": "1.5rem"
  "4": "2.5rem"
  "5": "4rem"
  "6": "clamp(5rem, 3rem + 5vw, 8rem)"
  gutter: "clamp(1rem, 0.6rem + 1.6vw, 2rem)"
  measure: "60ch"
components:
  button-primary:
    backgroundColor: "{colors.pencil-blue}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "0 1.375rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.pencil-blue-deep}"
    textColor: "{colors.sheet}"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.625rem 0.75rem"
  lesson-sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "2.5rem 2.5rem 4rem"
  finding:
    backgroundColor: "{colors.pencil-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "2.5rem"
  rail-item-current:
    backgroundColor: "{colors.pencil-wash}"
    textColor: "{colors.pencil-blue-deep}"
    rounded: "{rounded.md}"
    padding: "0.375rem 0.75rem"
  team-question:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "2.5rem"
---

# Design System: RAG, measured

## Overview

**Creative North Star: "The Annotated Report"**

The site reads like an annual report on a desk, with a careful reader's notes beside it: warm paper, black ink, and one
blue pencil that marks only what matters. The real 10-K pages are the pictures. A highlighted line on a balance sheet,
a count of right answers out of 150, a diagram of where the numbers go: the evidence carries the lesson and the type
stays out of its way.

Density is calm. A lesson is a white sheet on the paper ground, with the course list on the left and "On this page"
on the right, like promptingguide.ai. The home page is two columns: what the course is, and the pile of reports it was
measured on. Controls are quiet and exact: flat fills, 4px corners, a small lift on hover. Nothing competes with the
numbers.

The user chose the "Paper" palette over "Slate" (2026-10-23) and asked for pages that are not text-heavy.

**Key Characteristics:**
- One typeface (Schibsted Grotesk) for everything except real code.
- One accent, pencil blue, on actions, the current lesson, highlights on report pages and the finding.
- Depth by tone steps (paper, sheet, step), never shadows or rules.
- Real report pages as the imagery; drawn diagrams for what has no picture.
- Motion that rises content in from a visible state and stops.

## Colors

Warm paper and cool ink, with a single blue pencil.

### Primary
- **Pencil Blue** (#3d5a8a): the primary button, links, focus rings, toy-plot points that belong together, the
  highlight bar over a report line (at 30% opacity, multiply). Used sparingly.
- **Pencil Blue Deep** (#2c4570): hover on the primary button and links; the finding's big figure and its sample line;
  the current lesson's text.
- **Pencil Wash** (#e3e9f3): the finding panel, the current lesson in the rail, selection, hovered toy-table rows.

### Neutral
- **Paper** (#f6f4ef): the page ground; also the inner frame of diagrams and the "For engineers" fold on a white sheet.
- **Sheet** (#ffffff): the lesson sheet, demo result cards, report tiles.
- **Step** (#ebe7de): one tone down from paper: lesson tiles on the home page, hover on rail items, input borders,
  scrollbar thumb.
- **Ink** (#22252b): all running text and headings; the team-question panel's ground on the home page.
- **Soft** (#5d6470): secondary notes only: captions, "soon", table headers, the free-tier notice.

### Named Rules
**The One Pencil Rule.** Pencil blue marks the action, the current place and the evidence. If a second thing on the
screen wants to be blue, it is not important enough.

**The Full Ink Rule.** Running text is in ink at 16px or more. Soft grey is for notes beside the text, never the text.

## Typography

**Display and body font:** Schibsted Grotesk (with system-ui, sans-serif), self-hosted by `next/font`.
**Code font:** IBM Plex Mono, inside `<pre>` and `<code>` only.

**Character:** A plain, slightly newsy grotesk: confident in a big bold title, unremarkable in a paragraph, which is
the point.

### Hierarchy
- **Display, home** (700, clamp 3.25rem to 6rem, 0.92, -0.04em): the course name on the home page only.
- **Display** (700, clamp 2.5rem to 4.5rem, 1, -0.035em): a lesson's title and the home section titles.
- **Statement** (500, clamp 1.25rem to 1.75rem, 1.3, max 36ch on home, 40ch as a lesson lead): the one sentence under a
  title that says what the thing is; three lines at most.
- **Headline** (700, 1.5rem, 1.1, -0.02em): lesson section headings (h2).
- **Finding figure** (700, clamp 3rem to 4.5rem, 0.95, -0.04em): the measured result, e.g. "+7 → +2".
- **Body** (400, 1rem, 1.55, 60ch measure): running text, `text-wrap: pretty`.
- **Small** (400, 0.875rem): captions, sample size lines, notices.

### Named Rules
**The Two-Line Rule.** Every heading fits in two lines at every width, in English and in French. French runs about
20% longer: check it first.

**The Real-Code Rule.** Monospace appears only in real code blocks. Numbers that align use tabular figures
(`.num`), not a mono face.

## Layout

One gutter (clamp 1rem to 2rem) and one max width (90rem) for the bar and every section. Section gap
clamp 5rem to 8rem; inside a section the steps are 0.5, 1, 1.5, 2.5 and 4rem.

- **Lesson:** one column below 60rem (course list folds into a "Lessons" disclosure); course rail 13rem + sheet from
  60rem; rail + sheet + 13rem "On this page" from 80rem. Rails are sticky. Inside the sheet, prose keeps a 60ch measure;
  `.wide` blocks (toy, diagram, demo) take the full sheet.
- **Home:** hero in two equal columns from 64rem (intro left, report covers right) filling the first screen; then the
  four-answers field, then the course as the route a question takes.
- Two-column blocks (toy table and plot, "Try it" and its report page) stack below 64rem.

## Elevation & Depth

Flat. Depth comes from three tones: paper ground, white sheet, step tiles. There are no shadows at rest and no rules
or hairlines. The only outlines are the focus ring (2px pencil blue, offset 3px), the 3px pencil-blue outline on the
report tile that links to the question, and the 2px step outline on cropped report pages.

### Named Rules
**The Tone Step Rule.** Two surfaces are told apart by a step in tone, never by a line or a shadow.

## Shapes

Small, near-square corners: 4px on sheets, panels, buttons, inputs and tiles; 2px on report covers and the focus ring.
Report covers lie slightly rotated (±0.5 to 0.8deg) and staggered, like pages pulled from a pile; nothing else is
tilted.

## Components

Quiet and exact.

### Buttons
- **Shape:** gently squared (4px).
- **Primary:** pencil blue fill, white 700 text, 3rem tall, 0 1.375rem padding (demo button: 44px min, 0.625rem
  1.125rem).
- **Hover / Active:** deepens to Pencil Blue Deep and lifts 2px; press settles back with scale 0.98. 180ms,
  cubic-bezier(0.16, 1, 0.3, 1).
- **Secondary:** a plain underlined link in 600 weight beside the primary.
- **Disabled:** 60% opacity, progress cursor.

### Inputs
- **Style:** white field, 1px step border, 4px corners, 0.625rem 0.75rem padding.
- **Focus:** border turns pencil blue plus the global focus ring.

### Cards / Containers
- **Lesson sheet:** white on paper, 4px, padding 2.5rem (1.5rem 1rem on phones).
- **Finding:** pencil-wash panel, big figure left, sentence and sample line right from 48rem.
- **For engineers:** a paper-toned `<details>` fold with a white code block inside.
- **Team question (home):** an ink panel with the verbatim benchmark question (`lang="en"` on both locales) and the
  reference answer.

### Navigation
- **Bar:** wordmark left (700, 1.125rem), EN/FR switch right (the current locale in an ink pill). No other chrome.
- **Course rail:** plain list; hover gets a step background; the current lesson sits in pencil wash, deep blue 600;
  lessons not out yet are soft with "soon".
- **On this page:** soft links, pencil blue on hover.

### Signature: the live demo
A sentence box and "Run it live", the free-tier notice under it, then two white result cards (768 and 3,072 numbers)
with a storage bar and the first numbers as small dot bars. It shows a saved example on load; bars grow to their values
on each run.

### Signature: the highlighted report line
A cropped real 10-K page with a pencil-blue bar (30%, multiply) over the one line the example asks about.

## Do's and Don'ts

### Do:
- **Do** use real report pages, run results and saved outputs as the pictures; state sample size and model next to
  every number.
- **Do** start every animated element from its visible state in the server HTML; rise 24px with opacity, 70ms stagger,
  once; respect `prefers-reduced-motion`.
- **Do** check every page in French at 390px before calling it done.
- **Do** keep one primary action per screen.

### Don't:
- **Don't** add shadows, gradients, glass, hairline dividers or outlined boxes.
- **Don't** put a small label above a heading, number sections (01 / 02), or use tracked uppercase labels.
- **Don't** use monospace outside code.
- **Don't** invent testimonials, users, logos or statistics; every number traces to a run.
- **Don't** add a second accent colour.
