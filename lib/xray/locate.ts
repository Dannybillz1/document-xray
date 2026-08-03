/**
 * Tool-specific: narrow a cited chunk's highlight to the actual evidence.
 *
 * Resolution ladder, most precise first:
 *   1. Quote match — the model returns a verbatim quote per citation; find it
 *      in the chunk text (whitespace/punctuation-tolerant) and highlight only
 *      the text items that range touches.
 *   2. Sentence similarity — embed the chunk's sentences in-browser and
 *      highlight the one closest to the question vector.
 *   3. Whole chunk — the pre-existing behaviour, kept as the safety net.
 *
 * Everything here is pure and browser/node agnostic so it can be unit tested
 * without a DOM or a model.
 */
import { unionRects } from './chunker'
import type { DocChunk, PdfRect } from './types'

export type CharRange = { start: number; end: number }

/**
 * Lowercases, folds typographic variants to ASCII, and collapses whitespace
 * runs, keeping a map from each normalized character back to its original
 * index so matches can be projected onto the original text.
 */
export function normalizeWithMap(text: string): { norm: string; map: number[] } {
  const norm: string[] = []
  const map: number[] = []
  let pendingSpace = false
  for (let i = 0; i < text.length; i++) {
    let ch = text[i].toLowerCase()
    // Fold the typographic characters PDFs and models disagree on.
    if (ch === '‘' || ch === '’' || ch === 'ʼ') ch = "'"
    else if (ch === '“' || ch === '”') ch = '"'
    else if (ch === '–' || ch === '—' || ch === '−') ch = '-'
    if (/\s/.test(ch)) {
      pendingSpace = norm.length > 0
      continue
    }
    if (pendingSpace) {
      norm.push(' ')
      map.push(map[map.length - 1])
      pendingSpace = false
    }
    norm.push(ch)
    map.push(i)
  }
  return { norm: norm.join(''), map }
}

/** Projects a match in normalized coordinates back onto the original text. */
function projectRange(
  map: number[],
  normStart: number,
  normLength: number,
): CharRange {
  const start = map[normStart]
  const end = map[Math.min(normStart + normLength, map.length) - 1] + 1
  return { start, end }
}

/**
 * Finds a model-provided quote inside the chunk text. Exact normalized match
 * first; failing that, the longest sentence of the quote; failing that, its
 * longest word run of 5+ words. Returns null rather than guessing.
 */
export function findQuoteRange(chunkText: string, quote: string): CharRange | null {
  const trimmed = quote.trim()
  if (trimmed.length < 3) return null
  const haystack = normalizeWithMap(chunkText)

  const attempt = (needleText: string): CharRange | null => {
    const needle = normalizeWithMap(needleText).norm
    if (needle.length < 3) return null
    const at = haystack.norm.indexOf(needle)
    if (at === -1) return null
    return projectRange(haystack.map, at, needle.length)
  }

  const whole = attempt(trimmed)
  if (whole) return whole

  // The model may have stitched the quote across sentences or lightly edited
  // its edges: try each sentence of the quote, longest first.
  const sentences = splitSentences(trimmed)
    .map((r) => trimmed.slice(r.start, r.end))
    .sort((a, b) => b.length - a.length)
  for (const sentence of sentences) {
    const found = attempt(sentence)
    if (found) return found
  }

  // Last resort: the longest run of 5+ consecutive words from the quote.
  const words = trimmed.split(/\s+/)
  for (let size = Math.min(words.length, 12); size >= 5; size--) {
    for (let from = 0; from + size <= words.length; from++) {
      const found = attempt(words.slice(from, from + size).join(' '))
      if (found) return found
    }
  }
  return null
}

/** Splits text into sentence character ranges. Keeps it deliberately simple. */
export function splitSentences(text: string): CharRange[] {
  const ranges: CharRange[] = []
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const isBoundary = ch === '.' || ch === '!' || ch === '?' || ch === '\n'
    // Don't split decimals ("2.1s") or numbered headings ("3.2 Scope").
    const isDecimalDot =
      ch === '.' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '')
    if (isBoundary && !isDecimalDot) {
      const end = i + 1
      if (text.slice(start, end).trim().length > 0) ranges.push({ start, end })
      start = end
    }
  }
  if (text.slice(start).trim().length > 0) ranges.push({ start, end: text.length })
  // Merge fragments shorter than a plausible sentence into their neighbour so
  // abbreviation splits ("Dr." / "e.g.") don't produce confetti highlights.
  const merged: CharRange[] = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range.end - range.start < 20) last.end = range.end
    else merged.push({ ...range })
  }
  return merged
}

/** Rects for the text items a character range touches, merged into bands. */
export function rectsForRange(chunk: DocChunk, range: CharRange): PdfRect[] | null {
  if (!chunk.spans || chunk.spans.length === 0) return null
  const rects = chunk.spans
    .filter((span) => span.start < range.end && span.end > range.start)
    .map((span) => span.rect)
    .filter((rect): rect is PdfRect => rect !== null)
  return rects.length > 0 ? unionRects(rects) : null
}

/** A copy of the chunk narrowed to the given range, or the chunk unchanged. */
export function narrowChunk(chunk: DocChunk, range: CharRange | null): DocChunk {
  if (!range) return chunk
  const rects = rectsForRange(chunk, range)
  return rects ? { ...chunk, rects } : chunk
}

/**
 * Full resolution ladder for one cited chunk. `sentenceScorer` receives the
 * chunk's sentence texts and returns similarity scores against the question
 * (injected so tests can run without the embedding model).
 */
export async function resolveHighlight(
  chunk: DocChunk,
  quote: string | undefined,
  sentenceScorer?: (sentences: string[]) => Promise<number[]>,
): Promise<DocChunk> {
  if (quote) {
    const range = findQuoteRange(chunk.text, quote)
    if (range) return narrowChunk(chunk, range)
  }
  if (sentenceScorer) {
    try {
      const ranges = splitSentences(chunk.text)
      if (ranges.length > 1) {
        const scores = await sentenceScorer(
          ranges.map((r) => chunk.text.slice(r.start, r.end)),
        )
        let best = 0
        for (let i = 1; i < scores.length; i++) {
          if (scores[i] > scores[best]) best = i
        }
        return narrowChunk(chunk, ranges[best])
      }
    } catch {
      // Scoring is best-effort; fall through to the whole chunk.
    }
  }
  return chunk
}
