/**
 * Tool-specific: client-side PDF validation + positioned text extraction.
 * Runs entirely in the browser — the file never leaves the user's machine.
 */
import { AppError } from '@/lib/shell/errors'
import type { ExtractedDocument, TextItem } from './types'
import type { PDFDocumentProxy } from 'pdfjs-dist'

export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_PAGES = 50
/** Below this many total extracted characters we assume a scanned document. */
const MIN_TEXT_CHARS = 100

let workerConfigured = false

async function getPdfjs() {
  const pdfjs = await import('pdfjs-dist')
  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString()
    workerConfigured = true
  }
  return pdfjs
}

function assertLooksLikePdf(bytes: Uint8Array, fileName: string): void {
  if (bytes.length === 0) throw new AppError('EMPTY_FILE')
  // %PDF- may be preceded by a small amount of junk per spec; scan first 1KB.
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 1024))
  if (!head.includes('%PDF-')) {
    // A .docx renamed to .pdf is a ZIP: starts with PK. Either way: not a PDF.
    void fileName
    throw new AppError('NOT_A_PDF')
  }
}

export async function openPdf(file: File): Promise<{
  pdf: PDFDocumentProxy
  bytes: Uint8Array
}> {
  if (file.size > MAX_FILE_BYTES) throw new AppError('FILE_TOO_LARGE')
  const bytes = new Uint8Array(await file.arrayBuffer())
  assertLooksLikePdf(bytes, file.name)

  const pdfjs = await getPdfjs()
  let pdf: PDFDocumentProxy
  try {
    // pdf.js transfers the buffer to its worker; hand it a copy so callers
    // can keep using `bytes` (e.g. to render the viewer).
    pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise
  } catch (err) {
    if (err instanceof Error && err.name === 'PasswordException') {
      throw new AppError('PASSWORD_PROTECTED')
    }
    throw new AppError('UNPARSEABLE_PDF')
  }
  if (pdf.numPages > MAX_PAGES) throw new AppError('TOO_MANY_PAGES')
  return { pdf, bytes }
}

/**
 * Extracts every text item with its page number and bounding rect.
 * Throws SCANNED_PDF when the document has (almost) no text layer.
 */
export async function extractText(
  pdf: PDFDocumentProxy,
  fileName: string,
  onProgress?: (page: number, total: number) => void,
): Promise<ExtractedDocument> {
  const items: TextItem[] = []
  const pageSizes: { width: number; height: number }[] = []

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 1 })
    pageSizes.push({ width: viewport.width, height: viewport.height })

    const content = await page.getTextContent()
    for (const raw of content.items) {
      if (!('str' in raw) || raw.str.trim().length === 0) continue
      // transform = [scaleX, skewY, skewX, scaleY, x, y] in PDF units.
      const [, , , , tx, ty] = raw.transform as number[]
      const width = typeof raw.width === 'number' ? raw.width : 0
      const height = typeof raw.height === 'number' ? raw.height : 0
      const hasGeometry =
        Number.isFinite(tx) && Number.isFinite(ty) && width > 0 && height > 0
      items.push({
        text: raw.str,
        page: pageNum,
        rect: hasGeometry ? { x: tx, y: ty, width, height } : null,
      })
    }
    onProgress?.(pageNum, pdf.numPages)
  }

  const totalChars = items.reduce((sum, item) => sum + item.text.length, 0)
  if (totalChars < MIN_TEXT_CHARS) throw new AppError('SCANNED_PDF')

  return { fileName, pageCount: pdf.numPages, pageSizes, items }
}
