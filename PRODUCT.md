# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router, every page static under `/en/` and `/fr/` (`/` redirects to `/en`), Motion for React for the
motion layer, Python functions on Vercel for the live demos, Upstash Redis for the daily quota counters. Moved from
Astro to Next.js on 2026-10-23 for the motion and diagram work.

## Users

1. Directors and non-technical decision makers first: people who buy, approve or oversee an AI assistant over
   their company's documents and need to understand what it does and what to ask the team building it.
2. Developers second: people who wired up a RAG stack ("plug and hope") without knowing what each part does or
   evaluating it. They read the folded "For engineers" parts.

Arrival path: mostly from the author's LinkedIn series "RAG, measured" (recruiters and engineering managers
included).

## Product Purpose

A free course that explains how a RAG pipeline works, one component at a time: documents, chunks, embeddings,
search, the query, reranking, the answer, and measuring it. Success: a visitor leaves understanding what RAG does,
how a question travels through it, and that every choice has to be measured. It also shows the author's work to
hiring teams (AI engineer, Paris).

## Positioning

Every lesson is grounded in a measured result from the author's own experiments (150 FinanceBench questions over
84 annual reports, and other public benchmarks), with sample size and model stated, including results that went
the wrong way. Visitors can run parts of the pipeline live and see direct output.

## Operating Context

Read on desktop and phone, often straight from a LinkedIn post. Live demos call Gemini on the author's free-tier
keys for the first 2 weeks after launch, then on the visitor's own key; every demo shows a saved example by
default. Heavy steps (Docling, rerankers, the local model) appear as screenshots and saved outputs.

## Capabilities and Constraints

- 9 lessons, a closing quiz and a final playground; each lesson: the idea in plain words, the options compared, a diagram, a demo,
  the finding, a question for your team, a folded "For engineers" box.
- English and French on every page.
- One closing quiz (added 2026-11-01), no accounts.
- Free-tier notice next to every live input: Google may use what is sent; do not paste anything private.
- Open-source repo; no API key in the repo or the page.

## Brand Commitments

- Name: "RAG, measured" (FR "RAG, mesuré"), the same name as the LinkedIn series.
- Voice: first person ("I measured"), plain words, no hype, honest limits.
- The user chose the "Paper" direction: warm off-white ground, ink-blue accent, calm (the series' teal was too
  green for the site). Layout like promptingguide.ai: lesson list left, page sections right.
- Not text-heavy: the user does not read long text.

## Evidence on Hand

Results, tables and run logs from the author's experiments, kept in a separate private repository; the site
receives exported results and saved outputs. No testimonials, users or press exist; never invent them.

## Product Principles

1. Every number traceable to a run, with its sample size and model.
2. Simple, never false: a toy may simplify, then the lesson says what the real thing does.
3. Show before telling: diagram, demo and number carry the lesson; text supports them.
4. Directors first, engineers one click away.
5. Results that went the wrong way are part of the course.

## Accessibility & Inclusion

WCAG AA contrast, 16px body text, full keyboard use of demos; two languages.
