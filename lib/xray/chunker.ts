/**
 * Tool-specific: greedy chunking of positioned text items into ~500-token
 * chunks with ~50-token overlap. Token counts are approximated at 4 chars per
 * token, which is close enough for retrieval sizing.
 */
import type { ChunkSpan, DocChunk, PdfRect, TextItem } from './types'

const CHARS_PER_TOKEN = 4
export const CHUNK_TOKENS = 500
export const OVERLAP_TOKENS = 50
const CHUNK_CHARS = CHUNK_TOKENS * CHARS_PER_TOKEN
const OVERLAP_CHARS = OVERLAP_TOKENS * CHARS_PER_TOKEN

export function unionRects(rects: PdfRect[]): PdfRect[] {
  // Merge line-level rects into a few row bands to keep highlight DOM small:
  // group by similar y, then union x-extents per group.
  const sorted = [...rects].sort((a, b) => b.y - a.y)
  const bands: PdfRect[] = []
  for (const rect of sorted) {
    const last = bands[bands.length - 1]
    const sameBand = last && Math.abs(last.y - rect.y) < rect.height * 0.6
    if (sameBand) {
      const x = Math.min(last.x, rect.x)
      const right = Math.max(last.x + last.width, rect.x + rect.width)
      bands[bands.length - 1] = {
        x,
        y: Math.min(last.y, rect.y),
        width: right - x,
        height: Math.max(last.height, rect.height),
      }
    } else {
      bands.push(rect)
    }
  }
  return bands
}

function buildChunk(id: number, pieces: TextItem[]): DocChunk {
  const page = pieces[0].page
  const samePageRects = pieces
    .filter((piece) => piece.page === page && piece.rect !== null)
    .map((piece) => piece.rect as PdfRect)
  // Track each piece's character range inside the joined text (pieces are
  // joined with a single space) so sub-chunk ranges can map back to rects.
  const spans: ChunkSpan[] = []
  let offset = 0
  const parts: string[] = []
  for (const piece of pieces) {
    const start = offset
    parts.push(piece.text)
    offset += piece.text.length
    spans.push({
      start,
      end: offset,
      rect: piece.page === page ? piece.rect : null,
    })
    offset += 1 // the join(' ') separator
  }
  return {
    id: `c${id}`,
    text: parts.join(' '),
    page,
    rects: samePageRects.length > 0 ? unionRects(samePageRects) : null,
    spans,
  }
}

export function chunkDocument(items: TextItem[]): DocChunk[] {
  const chunks: DocChunk[] = []
  let current: TextItem[] = []
  let currentChars = 0

  const flush = () => {
    if (current.length === 0) return
    chunks.push(buildChunk(chunks.length, current))
    // Seed the next chunk with trailing items as overlap.
    const overlap: TextItem[] = []
    let overlapChars = 0
    for (let i = current.length - 1; i >= 0 && overlapChars < OVERLAP_CHARS; i--) {
      overlap.unshift(current[i])
      overlapChars += current[i].text.length
    }
    current = overlap
    currentChars = overlapChars
  }

  for (const item of items) {
    // Never let a chunk span a page boundary — keeps highlights coherent.
    if (current.length > 0 && item.page !== current[0].page) {
      chunks.push(buildChunk(chunks.length, current))
      current = []
      currentChars = 0
    }
    current = [...current, item]
    currentChars += item.text.length
    if (currentChars >= CHUNK_CHARS) flush()
  }
  if (current.length > 0 && currentChars > OVERLAP_CHARS) {
    chunks.push(buildChunk(chunks.length, current))
  } else if (current.length > 0 && chunks.length === 0) {
    chunks.push(buildChunk(0, current))
  }
  return chunks
}
