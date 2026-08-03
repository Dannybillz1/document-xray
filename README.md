# Document X-Ray

**Ask a PDF anything, and watch the evidence light up.**

The answer streams into a chat panel while the exact source passages highlight
in the viewer, which scrolls to the first one. Every claim carries a citation,
and every citation is one click from the passage it came from.

**Live:** https://document-xray.vercel.app

- [SPEC.md](SPEC.md), what it does, the limits, the acceptance criteria, and
  how each was verified
- [DECISIONS.md](DECISIONS.md), the trade-offs, including the ones that were
  wrong first time

---

## Why it exists

Most "chat with your PDF" tools give you an answer and ask you to trust it.
This one shows its working. If the model used three passages from three
different pages, you see all three, highlighted, on the page they came from.

The point is not that the answer is always right. It is that a wrong answer is
**detectable** without reading the whole document.

## How it works

1. PDF text is extracted **in the browser** (pdf.js) with page and position
   data.
2. Text is chunked to roughly 500 tokens with 50 tokens of overlap, never
   spanning a page boundary, storing a page number and bounding boxes.
3. Chunks are embedded **in the browser** via transformers.js
   (`Xenova/all-MiniLM-L6-v2`, about 25 MB, downloaded once and cached) in a
   Web Worker. No embeddings API, no server-side embedding cost.
4. On a question: embed in-browser, score by cosine similarity in-browser,
   send **only the top 5 passages** to `/api/ask`.
5. The route runs four cost gates, then calls the model with streaming. The
   model answers only from the supplied passages, names the ids it used, and
   returns a short verbatim quote per citation.
6. The frontend narrows each highlight to the quoted sentence (falling back
   to in-browser sentence similarity, then the whole passage) and scrolls to
   the first.
7. One credit is consumed, only after a complete answer has streamed.

**Privacy.** The document never leaves the browser. Nothing is persisted
anywhere. Server logs carry metadata only, never document text or questions.
Sessions purge after one hour.

## Local setup

```bash
npm install
cp .env.example .env.local   # then fill in values
npm run dev
```

Open http://localhost:3000.

Optional, the demo PDFs and test fixtures are already committed:

```bash
npx tsx scripts/generate-pdfs.ts
```

## Environment variables

Every variable is documented in [.env.example](.env.example). Summary:

| Variable | Where it runs | Purpose |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | **Server only** | Generation key. Read only in `app/api/ask/route.ts` |
| `OPENROUTER_MODEL` | **Server only** | Model id. Currently `kimi-k2.7-code-highspeed` |
| `OPENROUTER_BASE_URL` | **Server only** | Any OpenAI-compatible endpoint. Set to `https://api.moonshot.ai/v1` |
| `OPENROUTER_REASONING_EFFORT` | **Server only** | `low`. Kimi bills hidden reasoning as output tokens |
| `TOOL_ENABLED` | **Server only** | Kill switch. `false` means maintenance mode, zero API calls |
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | Public | Demo credit row. Safe to expose, RLS enforced |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Atomic daily-counter and credit RPCs |

`DAILY_CAP`, `RATE_LIMIT_ASKS_PER_HOUR` and `RATE_LIMIT_UPLOADS_PER_HOUR` are
deliberately **left unset in production** so the strict code defaults apply.
See [DECISIONS.md](DECISIONS.md) section 3.

Without Supabase values the app still runs: the credit meter shows "available"
and the daily cap falls back to an in-memory counter.

### Supabase

Run both SQL files in your project's SQL editor, in order:

1. [supabase/migration.sql](supabase/migration.sql), creates
   `docxray_demo_credit` (public read via RLS) and `docxray_usage_counters`,
   plus the `docxray_increment_daily_usage` RPC (service role only).
2. [supabase/credit-consume.sql](supabase/credit-consume.sql), the
   `docxray_consume_credit` RPC that ticks the credit down atomically, clamped
   at zero, service role only.

Top up or exhaust the demo by editing `remaining` on the `docxray_demo_credit`
row. Each successful answer decrements it by one. Failed and blocked requests
never do.

## Cost guards

Four gates, strict order, on every paid route:

| # | Gate | Blocked response |
| --- | --- | --- |
| 1 | `TOOL_ENABLED` kill switch, also enforced for all `/api/*` in `proxy.ts` | 503 |
| 2 | Per-IP rate limit, 3 asks and 3 uploads per hour | 429 |
| 3 | Global daily counter, atomic check-and-increment, 250 per day | 429 |
| 4 | Demo credit exhausted | 402 |

Only then is the model called. See `lib/shell/guards.ts`.

`runCostGuards()` must stay the first statement in any paid route, before the
request body is parsed. When a gate blocks, **zero** API calls are made.

Check what production is actually enforcing:

```bash
curl -s https://document-xray.vercel.app/api/status
```

## Verifying no key reaches the client bundle

The model API key is read exclusively in `app/api/ask/route.ts`. It is never
`NEXT_PUBLIC_` and never imported by a client component. Verify after any
change:

```bash
npm run build
grep -ro "sk-[A-Za-z0-9_-]\{8\}" .next/static && echo "LEAK" || echo "clean"
grep -rl "OPENROUTER\|sb_secret\|SERVICE_ROLE" .next/static && echo "LEAK" || echo "clean"
```

Both must print `clean`. Do not grep for a bare `sk-`, since minified code
contains substrings like `task-`.

## Manual test matrix

Fixtures live in `test-fixtures/`.

| Case | File | Expected |
| --- | --- | --- |
| Scanned PDF | `scanned.pdf` | "This looks like a scanned document. OCR isn't supported yet." |
| 200 pages | `200-pages.pdf` | "more than 50 pages" |
| `.docx` renamed | `renamed-docx.pdf` | "That file isn't a PDF" |
| Empty file | `empty.pdf` | "That file is empty" |
| Over 10 MB | any large file | "over the 10 MB limit" |
| Maintenance | `TOOL_ENABLED=false` | banner, zero API calls |
| Daily cap | `DAILY_CAP=0` | "daily budget is used up", zero model calls |
| Credit exhausted | credit row `remaining=0` | "demo credit is exhausted", zero model calls |
| Upload limit | drop 4 files in an hour | "hit the demo's hourly limit" |
| Credit tick-down | ask a question | credit meter drops by 1 |

The pure highlight-narrowing logic (chunk spans, quote matching, sentence
fallback) is covered by `npm test` (`scripts/test-locate.ts`, 24 cases across
five document styles). Everything else above is checked by hand, and
[SPEC.md](SPEC.md) section 9 says so explicitly rather than implying coverage
that does not exist.

## Deploy

```bash
vercel link
vercel env add OPENROUTER_API_KEY   # and the rest, except the three guardrails
vercel deploy --prod
```

Default Node.js runtime, since streaming works there and no edge config is
needed. The in-memory rate limiter is per-instance; the daily cap and credit
flag, both in Postgres, are the hard global backstops.

## Brand

The DTO circle monogram is rendered inline from a traced vector path in
`lib/shell/brand-mark.ts`, so it inherits `currentColor`.
`components/shell/BrandStamp.tsx` exports `BrandStamp` and `BrandSignature`.

**If you fork this, replace the mark with your own.** The monogram, the
"Document X-Ray" name and the DTO brand assets are reserved and are not
covered by the MIT licence. They are present only so the project builds and
runs. See [LICENSE](LICENSE).

## Licence

MIT for the source code. Brand assets and names are reserved, see the
trademark notice at the top of [LICENSE](LICENSE).
