/**
 * Unit tests for the highlight-narrowing logic (lib/xray/locate.ts) and the
 * chunker's span bookkeeping. Run with:  npx tsx scripts/test-locate.ts
 *
 * Deliberately exercises SEVERAL document styles — sports stats, a legal
 * clause with typographic punctuation, an invoice with decimals, a research
 * abstract, an HR policy — so the behaviour is proven general rather than
 * tuned to one question.
 */
import { chunkDocument } from '../lib/xray/chunker'
import {
  findQuoteRange,
  narrowChunk,
  normalizeWithMap,
  rectsForRange,
  resolveHighlight,
  splitSentences,
} from '../lib/xray/locate'
import type { DocChunk, PdfRect, TextItem } from '../lib/xray/types'

let passed = 0
let failed = 0

function check(name: string, condition: boolean, detail?: string) {
  if (condition) {
    passed++
    console.log(`  ok  ${name}`)
  } else {
    failed++
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

/** Builds a chunk from lines, one text item per line, stacked vertically. */
function chunkFromLines(lines: string[], page = 1): DocChunk {
  const items: TextItem[] = lines.map((text, i) => ({
    text,
    page,
    rect: { x: 50, y: 700 - i * 20, width: 500, height: 14 },
  }))
  const chunks = chunkDocument(items)
  if (chunks.length !== 1) throw new Error('fixture should produce one chunk')
  return chunks[0]
}

function rectArea(rects: PdfRect[] | null): number {
  return (rects ?? []).reduce((sum, r) => sum + r.width * r.height, 0)
}

async function main() {
  // -------------------------------------------------------------- fixtures

  const sportsLines = [
    'World Cup 2026 team statistics and match records for the group stage.',
    'France advanced comfortably through the knockout rounds this year.',
    'Mbappe scored 7 goals in the tournament, a personal best for him.',
    'The final was watched by a record global audience of two billion.',
    'Cape Verde reached the quarter finals in their first appearance.',
  ]
  const sportsChunk = chunkFromLines(sportsLines)

  const legalChunk = chunkFromLines([
    '4.1 Termination. Either party may terminate this Agreement with',
    'thirty (30) days’ written notice — the “Notice Period” — provided',
    'that all outstanding fees are settled before the effective date.',
    '4.2 Survival. Sections 5, 7 and 9 survive termination indefinitely.',
  ])

  const invoiceChunk = chunkFromLines([
    'Invoice INV-2044 issued 12 March. Payment due within 30 days.',
    'Line 1: consulting services, 12.5 hours at 90.00 per hour.',
    'Line 2: platform licence renewal, annual, 1,200.00 flat.',
    'Total due: 2,325.00. Late payments accrue 2.1 percent monthly.',
  ])

  const researchChunk = chunkFromLines([
    'Abstract. We study retrieval quality in browser-based pipelines.',
    'Our method reduces token usage by an order of magnitude in tests.',
    'Latency fell from 26 seconds to 2.1 seconds after the model swap.',
    'We conclude that measurement beats intuition for model selection.',
  ])

  const policyChunk = chunkFromLines([
    'Remote work policy, effective January. All employees are eligible',
    'after their probation period ends. Requests go to the line manager.',
    'Equipment is provided once per employee, e.g. laptop and monitor.',
    'Dr. Adeyemi approves exceptions for the operations department.',
  ])

  // --------------------------------------------- chunker span integrity

  console.log('\nchunker spans')
  {
    check('spans exist', (sportsChunk.spans?.length ?? 0) === 5)
    const roundTrips = (sportsChunk.spans ?? []).every(
      (span, i) => sportsChunk.text.slice(span.start, span.end) === sportsLines[i],
    )
    check('span offsets slice back to their source lines', roundTrips)

    // Realistic page lengths: the chunker drops sub-overlap tail fragments
    // (pre-existing policy), so each page must exceed the overlap threshold.
    const pageText = (label: string) =>
      `${label} paragraph one with enough prose to clear the overlap floor. `.repeat(5)
    const boundaryItems: TextItem[] = [
      { text: pageText('Page one'), page: 1, rect: { x: 0, y: 0, width: 10, height: 5 } },
      { text: pageText('Page two'), page: 2, rect: { x: 0, y: 0, width: 10, height: 5 } },
    ]
    const boundaryChunks = chunkDocument(boundaryItems)
    check(
      'chunks never span a page boundary (unchanged behaviour)',
      boundaryChunks.length === 2 && boundaryChunks.every((c, i) => c.page === i + 1),
      `got ${boundaryChunks.length} chunks: pages ${boundaryChunks.map((c) => c.page).join(',')}`,
    )
  }

  // ------------------------------------------------------- normalisation

  console.log('\nnormalisation')
  {
    const { norm } = normalizeWithMap('The  “Notice—Period”   ends')
    check(
      'folds curly quotes, em dashes, whitespace runs',
      norm === 'the "notice-period" ends',
      norm,
    )
    const { norm: n2, map } = normalizeWithMap('  leading space')
    check('leading whitespace dropped', n2 === 'leading space')
    check('map has one entry per normalised char', n2.length === map.length)
  }

  // -------------------------------------------------------- quote match

  console.log('\nquote matching (verbatim, across document styles)')
  {
    const cases: Array<{
      name: string
      chunk: DocChunk
      quote: string
      mustInclude: string
    }> = [
      {
        name: 'sports: exact sentence',
        chunk: sportsChunk,
        quote: 'Mbappe scored 7 goals in the tournament, a personal best for him.',
        mustInclude: 'Mbappe scored 7 goals',
      },
      {
        name: 'legal: typographic punctuation tolerated both ways',
        chunk: legalChunk,
        quote: "thirty (30) days' written notice - the \"Notice Period\"",
        mustInclude: 'written notice',
      },
      {
        name: 'invoice: quote with different whitespace',
        chunk: invoiceChunk,
        quote: 'Total  due:   2,325.00.',
        mustInclude: 'Total due: 2,325.00',
      },
      {
        name: 'research: decimal figures preserved',
        chunk: researchChunk,
        quote: 'Latency fell from 26 seconds to 2.1 seconds after the model swap.',
        mustInclude: '2.1 seconds',
      },
      {
        name: 'policy: mixed case quote',
        chunk: policyChunk,
        quote: 'REQUESTS GO TO THE LINE MANAGER.',
        mustInclude: 'Requests go to the line manager',
      },
    ]
    for (const { name, chunk, quote, mustInclude } of cases) {
      const range = findQuoteRange(chunk.text, quote)
      const sliced = range ? chunk.text.slice(range.start, range.end) : ''
      check(name, range !== null && sliced.includes(mustInclude), `got: "${sliced}"`)
    }

    const partial = findQuoteRange(
      sportsChunk.text,
      'According to the records, Mbappe scored 7 goals in the tournament overall.',
    )
    check(
      'edge-edited quote still resolves via word-run fallback',
      partial !== null &&
        sportsChunk.text.slice(partial.start, partial.end).includes('scored 7 goals'),
    )

    check(
      'absent quote returns null, never guesses',
      findQuoteRange(
        sportsChunk.text,
        'completely unrelated text about volcanoes and geology',
      ) === null,
    )
    check('trivial quote returns null', findQuoteRange(sportsChunk.text, 'a') === null)
  }

  // --------------------------------------------------- narrowing effect

  console.log('\nnarrowing reduces highlight area')
  {
    const narrowCases = [
      ['sports', sportsChunk, 'Mbappe scored 7 goals in the tournament, a personal best for him.'],
      ['legal', legalChunk, 'Sections 5, 7 and 9 survive termination indefinitely.'],
      ['invoice', invoiceChunk, 'Late payments accrue 2.1 percent monthly.'],
    ] as const
    for (const [name, chunk, quote] of narrowCases) {
      const range = findQuoteRange(chunk.text, quote)
      const narrowed = narrowChunk(chunk, range)
      const fullArea = rectArea(chunk.rects)
      const narrowArea = rectArea(narrowed.rects)
      check(
        `${name}: narrowed area is a strict, small subset`,
        narrowArea > 0 && narrowArea <= fullArea / 2,
        `full=${fullArea} narrow=${narrowArea}`,
      )
    }
    const noSpans: DocChunk = { id: 'c0', text: 'text', page: 1, rects: null }
    check(
      'chunk without spans falls back to itself',
      narrowChunk(noSpans, { start: 0, end: 4 }) === noSpans,
    )
    check(
      'range outside any span yields null rects',
      rectsForRange(sportsChunk, { start: 9999, end: 10000 }) === null,
    )
  }

  // -------------------------------------------------- sentence fallback

  console.log('\nsentence splitting and similarity fallback')
  {
    const ranges = splitSentences(invoiceChunk.text)
    const sentences = ranges.map((r) => invoiceChunk.text.slice(r.start, r.end))
    check(
      'decimals do not split sentences',
      sentences.some((s) => s.includes('2.1 percent monthly')),
      JSON.stringify(sentences),
    )
    const policySentences = splitSentences(policyChunk.text).map((r) =>
      policyChunk.text.slice(r.start, r.end),
    )
    check(
      'abbreviations (e.g., Dr.) do not produce fragment sentences',
      policySentences.every((s) => s.trim().length >= 20),
      JSON.stringify(policySentences),
    )

    // Mock scorer: bag-of-words overlap with a fixed question — simulates
    // embedding similarity deterministically, no model needed.
    const question = 'how did latency change after swapping the model'
    const scorer = async (sents: string[]) =>
      sents.map((s) => {
        const words = new Set(s.toLowerCase().split(/\W+/))
        return question.split(' ').filter((w) => words.has(w)).length
      })

    const resolved = await resolveHighlight(researchChunk, undefined, scorer)
    const fullArea = rectArea(researchChunk.rects)
    const resolvedArea = rectArea(resolved.rects)
    check(
      'no quote → sentence-similarity fallback narrows the highlight',
      resolvedArea > 0 && resolvedArea < fullArea,
      `full=${fullArea} resolved=${resolvedArea}`,
    )

    const conclusionQuote =
      'We conclude that measurement beats intuition for model selection.'
    const viaQuote = await resolveHighlight(researchChunk, conclusionQuote, scorer)
    const conclusionRange = findQuoteRange(researchChunk.text, conclusionQuote)
    check(
      'quote wins over sentence similarity when both are available',
      conclusionRange !== null &&
        JSON.stringify(viaQuote.rects) ===
          JSON.stringify(narrowChunk(researchChunk, conclusionRange).rects),
    )

    const failingScorer = async (): Promise<number[]> => {
      throw new Error('worker died')
    }
    const safe = await resolveHighlight(sportsChunk, undefined, failingScorer)
    check('scorer failure degrades to the whole chunk', safe === sportsChunk)
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
