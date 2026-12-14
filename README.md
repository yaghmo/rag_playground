# RAG, measured

[![RAG, measured: the 20-second video (click to play)](assets/brag.jpg)](assets/brag.mp4)

A free course on how AI search over your documents (RAG) works, one component at a time, with every lesson
grounded in a measured result and a live demo. English and French.

## What I measured

The lessons rest on one test bench: FinanceBench, 150 questions over 84 SEC filings, all searched together. A local Qwen3-8B on an 8 GB laptop GPU writes the answers and Gemini grades them, with numbers compared in code.

| Setup | Answers correct | Prompt tokens |
|---|---|---|
| Plain hybrid search, 5 chunks | 32.0% | 1,304 |
| An LLM planner picks the filings and writes search hints | 46.7% | 1,304 |
| Same, plus `bge-reranker-v2-m3`, 3 chunks | 54.0% | 806 |
| Ceiling: the model reads every chunk of the right pages | 75.3% | n/a |

The planner raised page hit@10 from 0.420 to 0.753. The reranker costs about 0.3 s per question (median retrieval 277 ms to 580 ms) and 1.15 GiB of GPU memory. On BEIR it moved nDCG@10 from 0.383 to 0.416 on FiQA and from 0.718 to 0.742 on SciFact.

Several things I tried did not pay off:
- A small MiniLM reranker moved the right page up for 30 questions and down or out for 40.
- Semantic chunking changed answers by a point or two and made ingestion 7 times slower.
- Sending one chunk and asking the model for more when needed never beat a fixed 5 chunks.
- Thinking mode added 8 points (46.7% to 54.7%) at 3 times the latency, so it is off by default.

The judge is my own. On 354 numeric answers the LLM judge marked a right answer wrong 21 times (5.9%), so the app now checks numbers in code and leaves only prose to the LLM.

The limits: one benchmark, 150 questions, one local generator. The page-type ordering rule was tuned on FinanceBench filings. On 28 reports it was not written for, it brought no gain.

## Run it

```bash
npm install
npm run dev        # the site, http://localhost:4321
npm test           # front-end tests (Vitest)
npm run check      # type check, including the French copy
uv sync && uv run pytest   # server function tests
```

## Live demos

`api/embed.py` is a Vercel Python function. It calls Gemini (`gemini-embedding-2`) on the site's keys under a daily
cap per key, counted in Upstash Redis, or on the visitor's own key sent in the `X-Gemini-Key` header. Keys and the
visitor's text are never logged. Every demo shows a saved example by default.

Settings are listed in `.env.example`. Never commit real values; on Vercel, set them in the project's environment
variables.

## Deploy your own copy

1. Fork, import the repo in Vercel.
2. Add the Upstash Redis integration (free plan) from the Vercel marketplace.
3. Set `GEMINI_API_KEY` (and optionally `GEMINI_API_KEY_2`), `EMBED_DAILY_CAP_PER_KEY`, `SITE_KEYS_UNTIL`.

Without keys or Upstash, the site still works: demos show their saved example, and visitors can use their own key.

## License

The code and the lessons are under the [MIT license](LICENSE).

Some files hold other people's material, which keeps its own terms:
- The questions and reference answers in `public/explorer/` and `public/playground/sample/` come from
  [FinanceBench](https://huggingface.co/datasets/PatronusAI/financebench) by Patronus AI, under CC BY-NC 4.0
  (non-commercial use, with credit).
- The report pages and passages in `public/` come from companies' Form 10-K filings with the US SEC.

This repository holds the course site. The test bench behind its numbers is in a separate private repository.
