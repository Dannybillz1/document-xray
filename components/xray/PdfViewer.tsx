'use client'
/**
 * Tool-specific: renders every page of the PDF to canvas with an absolutely
 * positioned highlight layer on top. When highlights change, smooth-scrolls
 * to the first one — this is the hero moment of the tool.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { DocChunk } from '@/lib/xray/types'
import { HighlightLayer } from './HighlightLayer'

const RENDER_SCALE = 1.5

type PdfViewerProps = {
  pdf: PDFDocumentProxy
  pageSizes: { width: number; height: number }[]
  highlightedChunks: DocChunk[]
  /** Bump to retrigger scroll even when the same chunks highlight again. */
  highlightKey: number
}

function PageCanvas({
  pdf,
  pageNumber,
  chunks,
}: {
  pdf: PDFDocumentProxy
  pageNumber: number
  chunks: DocChunk[]
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rendered, setRendered] = useState(false)
  const [cssSize, setCssSize] = useState<{ width: number; height: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    async function render() {
      const canvas = canvasRef.current
      if (!canvas) return
      const page = await pdf.getPage(pageNumber)
      if (cancelled) return
      const viewport = page.getViewport({ scale: RENDER_SCALE })
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(viewport.width * dpr)
      canvas.height = Math.floor(viewport.height * dpr)
      setCssSize({ width: viewport.width, height: viewport.height })
      await page.render({
        canvas,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      }).promise
      if (!cancelled) setRendered(true)
    }
    render().catch(() => setRendered(false))
    return () => {
      cancelled = true
    }
  }, [pdf, pageNumber])

  return (
    <div
      data-page={pageNumber}
      className="relative mx-auto mb-5 w-fit bg-white shadow-[0_8px_30px_rgba(0,0,0,0.5)] ring-1 ring-black/40"
      style={cssSize ? { width: cssSize.width, height: cssSize.height } : undefined}
    >
      <canvas
        ref={canvasRef}
        className="block"
        style={cssSize ? { width: cssSize.width, height: cssSize.height } : undefined}
      />
      {rendered && cssSize && (
        <HighlightLayer chunks={chunks} scale={RENDER_SCALE} cssSize={cssSize} />
      )}
    </div>
  )
}

export function PdfViewer({ pdf, pageSizes, highlightedChunks, highlightKey }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const chunksByPage = useMemo(() => {
    const map = new Map<number, DocChunk[]>()
    for (const chunk of highlightedChunks) {
      map.set(chunk.page, [...(map.get(chunk.page) ?? []), chunk])
    }
    return map
  }, [highlightedChunks])

  // Hero moment: auto-scroll to the first highlighted region.
  useEffect(() => {
    if (highlightedChunks.length === 0) return
    const firstPage = Math.min(...highlightedChunks.map((c) => c.page))
    const container = containerRef.current
    const pageEl = container?.querySelector<HTMLElement>(`[data-page="${firstPage}"]`)
    if (!container || !pageEl) return

    const first = highlightedChunks
      .filter((c) => c.page === firstPage)
      .sort((a, b) => (b.rects?.[0]?.y ?? 0) - (a.rects?.[0]?.y ?? 0))[0]
    const pageHeight = pageSizes[firstPage - 1]?.height ?? 0
    const rect = first?.rects?.[0]
    const offsetInPage = rect
      ? (pageHeight - rect.y - rect.height) * RENDER_SCALE
      : 0
    const target = pageEl.offsetTop + Math.max(0, offsetInPage - 120)
    container.scrollTo({ top: target, behavior: 'smooth' })
  }, [highlightKey, highlightedChunks, pageSizes])

  return (
    <div ref={containerRef} className="h-full overflow-y-auto bg-black/25 p-5">
      {Array.from({ length: pdf.numPages }, (_, i) => i + 1).map((pageNumber) => (
        <PageCanvas
          key={pageNumber}
          pdf={pdf}
          pageNumber={pageNumber}
          chunks={chunksByPage.get(pageNumber) ?? []}
        />
      ))}
    </div>
  )
}
