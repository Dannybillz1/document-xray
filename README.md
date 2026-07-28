# Document X-Ray

Ask a PDF anything — the answer streams into a chat panel while the exact
source passages light up in the viewer, which auto-scrolls to the first one.

First of eight portfolio tools, and the reusable template for the rest:

- **Generic shell** (reuse in every tool): `components/shell/`, `lib/shell/`,
  `proxy.ts`, `app/api/status`, `app/api/upload-ticket` — layout, credit
  meter, error/loading states, maintenance mode, rate limiting, cost guards,
  Supabase access, and the DTO brand signature.
- **Tool-specific**: `components/xray/`, `lib/xray/`, `app/api/ask` — swap
  these to build the next tool.

To start tool 02: copy the repo, delete the two tool-specific directories and
`app/api/ask`, and keep everything else.

## Branding

The DTO circle monogram is stamped in the shell header and footer, so every
tool built from this template carries it. `components/shell/BrandStamp.tsx`
renders `BrandStamp` (the mark) and `BrandSignature` (mark + "Built by DTO").

The mark is a vector traced from the master brand sheet, rendered inline so it
inherits `currentColor` — one asset covers the white, navy and black brand
variants. Pass `variant` to force a fixed colour.

Regenerate from an updated brand sheet:

```bash
python3 scripts/vectorize-brand.py <sheet.png> public/brand/dto-mark.svg  # vector
python3 scripts/extract-brand.py  <sheet.png> public/brand                # rasters + app icon
```

`scripts/extract-brand.py` also writes `public/brand/app-icon.png`; copy it to
`app/icon.png` to update the favicon. Both scripts read the WHITE VERSION
panel, whose luminance is an exact alpha mask; the panel bounds are constants
at the top of each script.

## How it works

1. PDF text is extracted **client-side** (pdf.js) with page + position data.
2. Text is chunked (~500 tokens, 50 overlap) with a page and bounding boxes
   per chunk.
3. Chunks are embedded **client-side** via transformers.js
   (`Xenova/all-MiniLM-L6-v2`, ~25 MB, downloaded once and cached by the
   browser) in a Web Worker. No embeddings API, no server-side embedding cost.
4. On a question: embed in-browser, cosine top-5 in-browser, send **only the
   selected chunk text** to `/api/ask`.
5. The API route calls the model (streaming). It answers only from the
   provided chunks and emits the chunk ids it used.
6. The frontend highlights those chunks and scrolls to the first.
7. One credit is consumed — only after a complete answer has streamed.

**Privacy:** files never leave the browser; nothing is persisted anywhere;
server logs contain metadata only (counts, sizes, timings — never text).
Sessions purge after 1 hour.

## Local setup

```bash
npm install
npx tsx scripts/generate-pdfs.ts   # regenerates demo PDFs + test fixtures (already committed)
cp .env.example .env.local          # then fill in values (see below)
npm run dev
```

Open http://localhost:3000.

## Environment variables

See [.env.example](.env.example) — every variable is documented there.
Summary:

| Variable | Where it runs | Purpose |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | **Server only** | Generation API key. Only read in `app/api/ask/route.ts`. |
| `OPENROUTER_MODEL` | **Server only** | Model ID; swap models with no code change. |
| `OPENROUTER_BASE_URL` | **Server only** | Any OpenAI-compatible endpoint. Defaults to OpenRouter; currently set to Moonshot (`https://api.moonshot.ai/v1`) with model `kimi-k3`. |
| `OPENROUTER_REASONING_EFFORT` | **Server only** | Optional; for thinking models like Kimi K3 (`low`/`high`/`max`). |
| `TOOL_ENABLED` | **Server only** | Kill switch. `false` = maintenance mode, zero API calls. |
| `DAILY_CAP` | **Server only** | Global ceiling on paid calls per UTC day (default 50). |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Server (read there despite the prefix) | Reads the demo-credit row. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Atomic daily-counter RPC. |

Without Supabase values the app still runs: the credit meter shows
"available" and the daily cap falls back to an in-memory counter.

### Supabase

Run both SQL files in your project's SQL editor, in order:

1. [supabase/migration.sql](supabase/migration.sql) — creates
   `docxray_demo_credit` (public read via RLS) and `docxray_usage_counters`,
   plus the `docxray_increment_daily_usage` RPC (service-role only).
2. [supabase/credit-consume.sql](supabase/credit-consume.sql) — the
   `docxray_consume_credit` RPC that ticks the credit down atomically,
   clamped at zero, service-role only.

Top up or exhaust the demo by editing `remaining` on the `docxray_demo_credit`
row in the dashboard. Each successful answer decrements it by one; failed and
blocked requests never do.

## Cost-guard order (every paid route, strictly)

1. `TOOL_ENABLED` kill switch (also enforced for all `/api/*` in `proxy.ts`)
2. Per-IP rate limit — 10 asks/hour, 3 uploads/hour (server-side, in-memory)
3. Global daily counter — atomic check-and-increment against `DAILY_CAP`
4. Demo-credit exhausted flag
5. **Only then** is the model called. See `lib/shell/guards.ts`.

`runCostGuards()` must stay the first statement in any paid route — before the
request body is even parsed.

## No key in the client bundle — and how to verify

The model API key is read exclusively in `app/api/ask/route.ts` (server
route handler). It is never `NEXT_PUBLIC_`, never imported by a client
component. Verify after any change:

```bash
npm run build
grep -ro "sk-[A-Za-z0-9_-]\{8\}" .next/static && echo "LEAK" || echo "clean"
grep -rl "OPENROUTER\|sb_secret\|SERVICE_ROLE" .next/static && echo "LEAK" || echo "clean"
```

(Don't grep for bare `sk-` — minified code contains substrings like `task-`.)

Both greps must print `clean`. (Next.js only inlines env vars prefixed
`NEXT_PUBLIC_` into client code; everything else stays server-side.)

## Manual test matrix

Fixtures in `test-fixtures/` (regenerate with the script above):

| Case | File | Expected |
| --- | --- | --- |
| Scanned PDF | `scanned.pdf` | "This looks like a scanned document. OCR isn't supported yet." |
| 200 pages | `200-pages.pdf` | "more than 50 pages" message |
| .docx renamed | `renamed-docx.pdf` | "That file isn't a PDF" message |
| Empty file | `empty.pdf` | "That file is empty" message |
| >10 MB | any big file | "over the 10 MB limit" message |
| Maintenance | set `TOOL_ENABLED=false` | banner, zero API calls |
| Daily cap | `DAILY_CAP=0` | "daily budget is used up", zero model calls |
| Credit exhausted | credit row `remaining=0` | "demo credit … is exhausted", zero model calls |
| Upload limit | drop 4 files in an hour | "hit the demo's hourly limit" |
| Credit tick-down | ask a question | credit meter drops by 1 |

To drive the file cases without a GUI: copy `test-fixtures/*.pdf` into
`public/_fixtures/`, then from the browser console fetch each one, wrap it in
a `File`, and dispatch a `drop` event at `[aria-label="Upload a PDF"]`. Delete
`public/_fixtures/` afterwards — it must not ship.

## Deploy (Vercel)

```bash
vercel link
vercel env add OPENROUTER_API_KEY      # + the rest from .env.example
vercel deploy --prod
```

Notes: default Node.js runtime (no edge config needed — streaming works on
Node), and the in-memory rate limiter is per-instance; Fluid Compute
instance reuse makes that acceptable for a demo, with the daily cap and
credit flag (both in Supabase) as the hard global backstops.
