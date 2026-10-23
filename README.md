# RAG, measured

A free course on how AI search over your documents (RAG) works, one component at a time, with every lesson
grounded in a measured result and a live demo. English and French.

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
