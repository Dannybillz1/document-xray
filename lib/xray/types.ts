/** Tool-specific types for Document X-Ray. */

/** Rectangle in PDF user-space units (origin bottom-left, per pdf.js). */
export type PdfRect = {
  x: number
  y: number
  width: number
  height: number
}

/** One positioned text item extracted from a page. */
export type TextItem = {
  text: string
  page: number
  rect: PdfRect | null
}

/**
 * Maps a character range of a chunk's text back to one positioned text item,
 * so a sub-chunk range (a quoted sentence) can resolve to page rectangles.
 */
export type ChunkSpan = {
  /** Inclusive start offset into DocChunk.text. */
  start: number
  /** Exclusive end offset into DocChunk.text. */
  end: number
  rect: PdfRect | null
}

/** A retrieval chunk: ~500 tokens of text plus where it lives in the doc. */
export type DocChunk = {
  id: string
  text: string
  page: number
  /** Null means position could not be resolved → highlight the whole page. */
  rects: PdfRect[] | null
  /** Per-item offsets for precise sub-chunk highlighting. Absent on legacy data. */
  spans?: ChunkSpan[]
}

export type ExtractedDocument = {
  fileName: string
  pageCount: number
  /** Page sizes in PDF units, indexed by page number (1-based). */
  pageSizes: { width: number; height: number }[]
  items: TextItem[]
}

export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
  /** Chunk ids that grounded an assistant answer. */
  sourceChunkIds?: string[]
  /**
   * Cited chunks with rects narrowed to the quoted evidence, so citation
   * clicks re-light the precise passage rather than the whole chunk.
   */
  sourceHighlights?: DocChunk[]
  error?: boolean
}

export type AskRequestBody = {
  question: string
  chunks: { id: string; text: string; page: number }[]
}
