'use client'
/**
 * Tool-specific: renders every page of the PDF to canvas with an absolutely
 * positioned highlight layer on top. When highlights change, the viewer
 * smooth-scrolls to the first one — the hero moment of the tool. A toolbar
 * provides page navigation, zoom, and document reset; an imperative handle
 * exposes the same controls for keyboard shortcuts.
 */
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { DocChunk } from '@/lib/xray/types'
import { HighlightLayer } from './HighlightLayer'

const BASE_SCALE = 1.5
const MIN_SCALE = 0.5
const MAX_SCALE = 3
const ZOOM_FACTOR = 1.25

export type PdfViewerHandle = {
  scrollToPage: (page: number) => void
  stepPage: (delta: number) => void
  zoomBy: (direction: 1 | -1) => void
}

export type PdfFocus = { chunkId: string; key: number }

type PdfViewerProps = {
  pdf: PDFDocumentProxy
  fileName: string
  pageSizes: { width: number; height: number }[]
  highlightedChunks: DocChunk[]
  /** Bump to retrigger scroll even when the same chunks highlight again. */
  highlightKey: number
  /** Citation-click focus: scroll to this chunk and pulse its highlight. */
  focus: PdfFocus | null
  onReset: () => void
  ref?: Ref<PdfViewerHandle>
}

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

function SvgIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

function ToolbarButton({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void
  disabled?: boolean
  label: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded-md text-mist transition-colors hover:bg-panel-2 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  )
}

function PageCanvas({
  pdf,
  pageNumber,
  scale,
  chunks,
  focusedChunkId,
  sweepKey,
}: {
  pdf: PDFDocumentProxy
  pageNumber: number
  scale: number
  chunks: DocChunk[]
  focusedChunkId: string | null
  sweepKey: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rendered, setRendered] = useState(false)
  const [cssSize, setCssSize] = useState<{ width: number; height: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    let task: { cancel: () => void } | null = null
    setRendered(false)
    async function render() {
      const canvas = canvasRef.current
      if (!canvas) return
      const page = await pdf.getPage(pageNumber)
      if (cancelled) return
      const viewport = page.getViewport({ scale })
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(viewport.width * dpr)
      canvas.height = Math.floor(viewport.height * dpr)
      setCssSize({ width: viewport.width, height: viewport.height })
      const renderTask = page.render({
        canvas,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      })
      task = renderTask
      await renderTask.promise
      if (!cancelled) setRendered(true)
    }
    render().catch(() => {
      if (!cancelled) setRendered(false)
    })
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [pdf, pageNumber, scale])

  return (
    <div
      data-page={pageNumber}
      className="relative mx-auto mb-5 w-fit bg-white shadow-[0_10px_40px_rgba(0,0,0,0.6)] ring-1 ring-black/50"
      style={cssSize ? { width: cssSize.width, height: cssSize.height } : undefined}
    >
      <canvas
        ref={canvasRef}
        className="block"
        style={cssSize ? { width: cssSize.width, height: cssSize.height } : undefined}
      />
      {rendered && cssSize && (
        <HighlightLayer
          chunks={chunks}
          scale={scale}
          cssSize={cssSize}
          focusedChunkId={focusedChunkId}
          sweepKey={sweepKey}
        />
      )}
    </div>
  )
}

export function PdfViewer({
  pdf,
  fileName,
  pageSizes,
  highlightedChunks,
  highlightKey,
  focus,
  onReset,
  ref,
}: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const currentPageRef = useRef(1)
  const scrollRafRef = useRef(0)
  const [scale, setScale] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  // Fit the document width once, on mount.
  useEffect(() => {
    const container = containerRef.current
    if (!container || pageSizes.length === 0) return
    const maxWidth = Math.max(...pageSizes.map((p) => p.width))
    if (maxWidth <= 0) return
    setScale(clampScale((container.clientWidth - 96) / maxWidth))
  }, [pageSizes])

  const chunksByPage = useMemo(() => {
    const map = new Map<number, DocChunk[]>()
    for (const chunk of highlightedChunks) {
      map.set(chunk.page, [...(map.get(chunk.page) ?? []), chunk])
    }
    return map
  }, [highlightedChunks])

  const scrollToPage = useCallback(
    (page: number) => {
      const container = containerRef.current
      if (!container) return
      const clamped = Math.min(pdf.numPages, Math.max(1, Math.round(page)))
      const el = container.querySelector<HTMLElement>(`[data-page="${clamped}"]`)
      if (el) container.scrollTo({ top: el.offsetTop - 12, behavior: 'smooth' })
    },
    [pdf.numPages],
  )

  const zoomBy = useCallback((direction: 1 | -1) => {
    setScale((current) => {
      if (current === null) return current
      return clampScale(direction === 1 ? current * ZOOM_FACTOR : current / ZOOM_FACTOR)
    })
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      scrollToPage,
      stepPage: (delta: number) => scrollToPage(currentPageRef.current + delta),
      zoomBy,
    }),
    [scrollToPage, zoomBy],
  )

  const scrollToChunk = useCallback(
    (chunk: DocChunk) => {
      const container = containerRef.current
      if (!container || scale === null) return
      const pageEl = container.querySelector<HTMLElement>(`[data-page="${chunk.page}"]`)
      if (!pageEl) return
      const pageHeight = pageSizes[chunk.page - 1]?.height ?? 0
      const rect = chunk.rects?.[0]
      const offsetInPage = rect ? (pageHeight - rect.y - rect.height) * scale : 0
      container.scrollTo({
        top: pageEl.offsetTop + Math.max(0, offsetInPage - 160),
        behavior: 'smooth',
      })
    },
    [pageSizes, scale],
  )

  // Hero moment: auto-scroll to the first highlighted region.
  useEffect(() => {
    if (highlightedChunks.length === 0 || scale === null) return
    const first = [...highlightedChunks].sort(
      (a, b) => a.page - b.page || (b.rects?.[0]?.y ?? 0) - (a.rects?.[0]?.y ?? 0),
    )[0]
    if (first) scrollToChunk(first)
  }, [highlightKey, highlightedChunks, scale, scrollToChunk])

  // Citation clicks: scroll to the focused chunk. Declared after the hero
  // effect so it wins when both fire in the same commit.
  useEffect(() => {
    if (!focus) return
    const chunk = highlightedChunks.find((c) => c.id === focus.chunkId)
    if (chunk) scrollToChunk(chunk)
  }, [focus, highlightedChunks, scrollToChunk])

  // Page indicator: track the page nearest the upper third of the viewport.
  const handleScroll = useCallback(() => {
    cancelAnimationFrame(scrollRafRef.current)
    scrollRafRef.current = requestAnimationFrame(() => {
      const container = containerRef.current
      if (!container) return
      const marker = container.scrollTop + container.clientHeight * 0.3
      let page = 1
      container.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => {
        if (el.offsetTop - 12 <= marker) page = Number(el.dataset.page ?? '1')
      })
      currentPageRef.current = page
      setCurrentPage(page)
    })
  }, [])

  const zoomPercent = Math.round(((scale ?? BASE_SCALE) / BASE_SCALE) * 100)

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-panel/70 px-3 backdrop-blur">
        <span className="shrink-0 text-xray">
          <SvgIcon>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
          </SvgIcon>
        </span>
        <span className="min-w-0 truncate text-[13px] text-mist" title={fileName}>
          {fileName}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <ToolbarButton
            onClick={() => scrollToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            label="Previous page ( [ )"
          >
            <SvgIcon>
              <path d="m18 15-6-6-6 6" />
            </SvgIcon>
          </ToolbarButton>
          <span className="w-14 text-center font-mono text-[11px] tabular-nums text-fog">
            {currentPage}
            <span className="text-fog/60"> / {pdf.numPages}</span>
          </span>
          <ToolbarButton
            onClick={() => scrollToPage(currentPage + 1)}
            disabled={currentPage >= pdf.numPages}
            label="Next page ( ] )"
          >
            <SvgIcon>
              <path d="m6 9 6 6 6-6" />
            </SvgIcon>
          </ToolbarButton>
          <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-line" />
          <ToolbarButton onClick={() => zoomBy(-1)} disabled={scale === null} label="Zoom out ( - )">
            <SvgIcon>
              <path d="M5 12h14" />
            </SvgIcon>
          </ToolbarButton>
          <span className="w-11 text-center font-mono text-[11px] tabular-nums text-fog">
            {zoomPercent}%
          </span>
          <ToolbarButton onClick={() => zoomBy(1)} disabled={scale === null} label="Zoom in ( + )">
            <SvgIcon>
              <path d="M12 5v14M5 12h14" />
            </SvgIcon>
          </ToolbarButton>
          <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={onReset}
            title="Close this document and start over"
            className="flex h-7 items-center gap-1.5 rounded-md border border-line px-2.5 text-[11px] font-medium text-mist transition-colors hover:border-bad/40 hover:text-bad"
          >
            <SvgIcon>
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </SvgIcon>
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </div>
      {scale === null ? (
        <div ref={containerRef} className="min-h-0 flex-1 overflow-y-auto bg-black/40 p-6">
          {pageSizes.slice(0, 3).map((size, i) => (
            <div
              key={i}
              className="mx-auto mb-6 w-full max-w-[640px] animate-pulse rounded-sm bg-panel"
              style={{ aspectRatio: `${size.width} / ${size.height}` }}
            />
          ))}
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="relative min-h-0 flex-1 overflow-y-auto bg-black/40 p-5"
        >
          {Array.from({ length: pdf.numPages }, (_, i) => i + 1).map((pageNumber) => (
            <PageCanvas
              key={pageNumber}
              pdf={pdf}
              pageNumber={pageNumber}
              scale={scale}
              chunks={chunksByPage.get(pageNumber) ?? []}
              focusedChunkId={focus?.chunkId ?? null}
              sweepKey={highlightKey}
            />
          ))}
        </div>
      )}
    </div>
  )
}
