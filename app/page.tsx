'use client'
/**
 * Document X-Ray: single page — PDF viewer left, chat right.
 * All document processing (parse, chunk, embed, retrieve) happens in the
 * browser; only the question + top chunks are sent to /api/ask.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '@/components/shell/ToolShell'
import { ErrorState } from '@/components/shell/ErrorState'
import { MaintenanceBanner } from '@/components/shell/MaintenanceBanner'
import { useToolStatus } from '@/components/shell/status'
import { UploadDropzone } from '@/components/xray/UploadDropzone'
import {
  PdfViewer,
  type PdfViewerHandle,
  type PdfFocus,
} from '@/components/xray/PdfViewer'
import { ChatPanel, ASK_INPUT_ID } from '@/components/xray/ChatPanel'
import { PipelineStatus } from '@/components/xray/PipelineStatus'
import { GuideSteps } from '@/components/xray/GuideSteps'
import { ExampleResult } from '@/components/xray/ExampleResult'
import { AppError, ERROR_MESSAGES } from '@/lib/shell/errors'
import {
  openPdf,
  extractText,
  MAX_PAGES,
  MAX_FILE_BYTES,
} from '@/lib/xray/pdf-extract'
import { chunkDocument } from '@/lib/xray/chunker'
import { EmbeddingEngine } from '@/lib/xray/embeddings'
import { resolveHighlight } from '@/lib/xray/locate'
import { topKSimilar } from '@/lib/xray/similarity'
import type { ChatMessage, DocChunk, ExtractedDocument } from '@/lib/xray/types'

const SESSION_TTL_MS = 60 * 60 * 1000

const PIPELINE_STEPS = [
  { key: 'ticket', label: 'Checking availability' },
  { key: 'read', label: 'Opening the PDF' },
  { key: 'extract', label: 'Extracting positioned text' },
  { key: 'chunk', label: 'Chunking passages' },
  { key: 'model', label: 'Loading embedding model' },
  { key: 'embed', label: 'Embedding passages' },
] as const

type StepKey = (typeof PIPELINE_STEPS)[number]['key']

type Phase =
  | { name: 'idle' }
  | { name: 'processing'; step: StepKey; detail?: string; progress?: number }
  | { name: 'ready' }

const SUGGESTIONS = [
  'Summarize this document in three sentences.',
  'What are the key takeaways?',
  'What dates, deadlines, or figures are mentioned?',
  'What action items or next steps are listed?',
]

const SHORTCUTS = [
  { keys: '/', label: 'ask' },
  { keys: '[ ]', label: 'pages' },
  { keys: '+ −', label: 'zoom' },
  { keys: 'esc', label: 'dismiss' },
]

/** Tool-specific entries for the public Limits & safeguards panel. */
const GUARDRAILS = [
  {
    label: `PDFs with a text layer, up to ${MAX_PAGES} pages and ${MAX_FILE_BYTES / 1024 / 1024} MB`,
    detail:
      'Every page is rendered at full resolution in your browser, which is what sets the page ceiling. Larger or longer documents are refused with a specific reason rather than a generic failure.',
  },
  {
    label: 'Scanned documents are declined, not guessed at',
    detail:
      'If a PDF has no extractable text the tool says so plainly. It will not run OCR or fabricate an answer from a document it cannot read.',
  },
  {
    label: 'Answers are grounded, or absent',
    detail:
      'The model is given only the passages retrieved from your document and instructed to answer from those alone — if they do not contain the answer, it says so instead of drawing on outside knowledge.',
  },
]

type LoadedDoc = {
  pdf: PDFDocumentProxy
  extracted: ExtractedDocument
  chunks: DocChunk[]
  vectors: number[][]
}

export default function DocumentXrayPage() {
  const { status, isExhausted, refresh } = useToolStatus()
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const [doc, setDoc] = useState<LoadedDoc | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const [highlighted, setHighlighted] = useState<DocChunk[]>([])
  const [highlightKey, setHighlightKey] = useState(0)
  const [focus, setFocus] = useState<PdfFocus | null>(null)
  const [exampleOpen, setExampleOpen] = useState(false)

  const engineRef = useRef<EmbeddingEngine | null>(null)
  const purgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const viewerRef = useRef<PdfViewerHandle>(null)

  const getEngine = () => {
    if (!engineRef.current) engineRef.current = new EmbeddingEngine()
    return engineRef.current
  }

  // Ephemeral processing: purge everything after 1 hour or on unload.
  const purgeSession = useCallback((showExpiry: boolean) => {
    if (purgeTimerRef.current) {
      clearTimeout(purgeTimerRef.current)
      purgeTimerRef.current = null
    }
    engineRef.current?.dispose()
    engineRef.current = null
    setDoc((current) => {
      current?.pdf.loadingTask.destroy().catch(() => undefined)
      return null
    })
    setMessages([])
    setStreamingText(null)
    setHighlighted([])
    setFocus(null)
    setPhase({ name: 'idle' })
    if (showExpiry) setError(ERROR_MESSAGES.SESSION_EXPIRED)
  }, [])

  useEffect(() => {
    return () => purgeSession(false)
  }, [purgeSession])

  const armPurgeTimer = useCallback(() => {
    if (purgeTimerRef.current) clearTimeout(purgeTimerRef.current)
    purgeTimerRef.current = setTimeout(() => purgeSession(true), SESSION_TTL_MS)
  }, [purgeSession])

  // Keyboard shortcuts: "/" or Cmd/Ctrl+K focus the ask box, [ ] turn pages,
  // + / − zoom the viewer, Esc dismisses errors and blurs the input.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.getElementById(ASK_INPUT_ID)?.focus()
        return
      }
      if (e.key === 'Escape') {
        setError(null)
        if (target && typeof target.blur === 'function') target.blur()
        return
      }
      if (isTyping) return
      if (e.key === '/') {
        e.preventDefault()
        document.getElementById(ASK_INPUT_ID)?.focus()
      } else if (e.key === '[') {
        viewerRef.current?.stepPage(-1)
      } else if (e.key === ']') {
        viewerRef.current?.stepPage(1)
      } else if (e.key === '+' || e.key === '=') {
        viewerRef.current?.zoomBy(1)
      } else if (e.key === '-') {
        viewerRef.current?.zoomBy(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      setMessages([])
      setHighlighted([])
      setFocus(null)
      try {
        // Server-enforced upload limit (3/h) — the file itself never leaves
        // the browser; this only obtains permission to process another one.
        setPhase({ name: 'processing', step: 'ticket' })
        const ticket = await fetch('/api/upload-ticket', { method: 'POST' })
        if (!ticket.ok) {
          const json = await ticket.json().catch(() => null)
          throw new Error(json?.error ?? 'Upload limit reached. Try again later.')
        }

        setPhase({ name: 'processing', step: 'read' })
        const { pdf } = await openPdf(file)
        const extracted = await extractText(pdf, file.name, (page, total) =>
          setPhase({
            name: 'processing',
            step: 'extract',
            detail: `page ${page} / ${total}`,
            progress: Math.round((page / total) * 100),
          }),
        )
        setPhase({ name: 'processing', step: 'chunk' })
        const chunks = chunkDocument(extracted.items)

        setPhase({
          name: 'processing',
          step: 'model',
          detail: 'first run downloads ~25 MB',
        })
        const engine = getEngine()
        const stopModelProgress = engine.onModelProgress((pct) =>
          setPhase({
            name: 'processing',
            step: 'model',
            detail: 'downloading weights',
            progress: pct,
          }),
        )
        const vectors = await engine.embed(
          chunks.map((chunk) => chunk.text),
          ({ done, total }) => {
            if (done !== undefined && total !== undefined) {
              setPhase({
                name: 'processing',
                step: 'embed',
                detail: `${done} / ${total} passages`,
                progress: Math.round((done / total) * 100),
              })
            }
          },
        )
        stopModelProgress()

        setDoc({ pdf, extracted, chunks, vectors })
        setPhase({ name: 'ready' })
        armPurgeTimer()
      } catch (err) {
        setPhase({ name: 'idle' })
        if (err instanceof AppError) setError(err.message)
        else if (err instanceof Error) setError(err.message)
        else setError(ERROR_MESSAGES.UNPARSEABLE_PDF)
      }
    },
    [armPurgeTimer],
  )

  const handleAsk = useCallback(
    async (question: string) => {
      if (!doc) return
      setError(null)
      setHighlighted([])
      setFocus(null)
      setMessages((prev) => [...prev, { role: 'user', content: question }])
      setStreamingText('')

      try {
        const [queryVector] = await getEngine().embed([question])
        const top = topKSimilar(queryVector, doc.vectors)
        const selected = top.map(({ index }) => doc.chunks[index])

        const res = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            chunks: selected.map(({ id, text, page }) => ({ id, text, page })),
          }),
        })

        if (!res.ok || !res.body) {
          const json = await res.json().catch(() => null)
          throw new Error(json?.error ?? ERROR_MESSAGES.UPSTREAM_FAILED)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let answer = ''
        let usedChunkIds: string[] = []
        let quotes: Record<string, string> = {}

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const events = buffer.split('\n\n')
          buffer = events.pop() ?? ''
          for (const event of events) {
            for (const line of event.split('\n')) {
              if (!line.startsWith('data: ')) continue
              const payload = JSON.parse(line.slice(6))
              if (typeof payload.token === 'string') {
                answer += payload.token
                setStreamingText(answer)
              } else if (Array.isArray(payload.usedChunkIds)) {
                usedChunkIds = payload.usedChunkIds
                if (payload.quotes && typeof payload.quotes === 'object') {
                  quotes = payload.quotes
                }
              } else if (typeof payload.error === 'string') {
                throw new Error(payload.error)
              }
            }
          }
        }

        const usedChunks = doc.chunks.filter((chunk) =>
          usedChunkIds.includes(chunk.id),
        )
        // Narrow each citation to its evidence: model quote first, then the
        // sentence closest to the question, then the whole chunk unchanged.
        const scoreSentences = async (sentences: string[]) => {
          const vectors = await getEngine().embed(sentences)
          return vectors.map((vector) =>
            vector.reduce((sum, x, i) => sum + x * queryVector[i], 0),
          )
        }
        const highlightChunks = await Promise.all(
          usedChunks.map((chunk) =>
            resolveHighlight(chunk, quotes[chunk.id], scoreSentences),
          ),
        )
        setStreamingText(null)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: answer.trim() || 'No answer was returned.',
            sourceChunkIds: usedChunks.map((chunk) => chunk.id),
            sourceHighlights: highlightChunks,
          },
        ])
        // Hero moment: light up the sources and scroll to the first.
        setHighlighted(highlightChunks)
        setHighlightKey((key) => key + 1)
        // The server has consumed one credit by now; refresh the meter.
        refresh()
      } catch (err) {
        setStreamingText(null)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              err instanceof Error ? err.message : ERROR_MESSAGES.UPSTREAM_FAILED,
            error: true,
          },
        ])
        refresh()
      }
    },
    [doc, refresh],
  )

  // Citation click: re-light that answer's full source set and scroll the
  // viewer to the specific cited passage. Prefers the answer's narrowed
  // highlights; falls back to whole chunks for messages without them.
  const handleSourceClick = useCallback(
    (chunkIds: string[], focusChunkId: string, highlights?: DocChunk[]) => {
      if (!doc) return
      const chunks =
        highlights && highlights.length > 0
          ? highlights
          : doc.chunks.filter((chunk) => chunkIds.includes(chunk.id))
      if (chunks.length === 0) return
      setHighlighted(chunks)
      setFocus({ chunkId: focusChunkId, key: Date.now() })
    },
    [doc],
  )

  const handleReset = useCallback(() => {
    purgeSession(false)
  }, [purgeSession])

  const toolDisabled = status !== null && !status.enabled
  const blockedMessage = toolDisabled
    ? ERROR_MESSAGES.MAINTENANCE
    : isExhausted
      ? ERROR_MESSAGES.CREDIT_EXHAUSTED
      : null

  return (
    <ToolShell
      toolName="Document X-Ray"
      tagline="Ask a PDF anything — see exactly where the answer came from."
      shortcuts={SHORTCUTS}
      guardrails={GUARDRAILS}
    >
      {toolDisabled ? (
        <MaintenanceBanner
          title="Down for maintenance"
          message={ERROR_MESSAGES.MAINTENANCE}
        />
      ) : (
        <div className="flex h-full flex-col">
        <GuideSteps
          exampleOpen={exampleOpen}
          onToggleExample={() => setExampleOpen((open) => !open)}
        />
        <div className="relative min-h-0 flex-1">
        {exampleOpen && <ExampleResult onClose={() => setExampleOpen(false)} />}
        <div className="flex h-full flex-col md:flex-row">
          <section
            aria-label="Document viewer"
            className="min-h-0 flex-1 border-b border-line md:border-b-0 md:border-r"
          >
            {doc ? (
              <PdfViewer
                ref={viewerRef}
                pdf={doc.pdf}
                fileName={doc.extracted.fileName}
                pageSizes={doc.extracted.pageSizes}
                highlightedChunks={highlighted}
                highlightKey={highlightKey}
                focus={focus}
                onReset={handleReset}
              />
            ) : (
              <div className="flex h-full flex-col overflow-y-auto">
                {error && (
                  <div className="p-4 pb-0">
                    <ErrorState message={error} onDismiss={() => setError(null)} />
                  </div>
                )}
                {phase.name === 'processing' ? (
                  <PipelineStatus
                    steps={PIPELINE_STEPS}
                    currentKey={phase.step}
                    detail={phase.detail}
                    progress={phase.progress}
                  />
                ) : (
                  <UploadDropzone
                    onFile={handleFile}
                    disabled={phase.name !== 'idle'}
                  />
                )}
              </div>
            )}
          </section>
          <section
            aria-label="Chat"
            className={`flex flex-col bg-panel/40 md:h-auto md:w-[420px] ${doc ? 'h-2/5' : 'h-[22%]'}`}
          >
            {doc && error && (
              <div className="p-3 pb-0">
                <ErrorState message={error} onDismiss={() => setError(null)} />
              </div>
            )}
            <ChatPanel
              messages={messages}
              streamingText={streamingText}
              isBusy={streamingText !== null}
              isBlocked={doc === null || isExhausted || toolDisabled}
              blockedMessage={doc === null ? null : blockedMessage}
              chunks={doc?.chunks ?? []}
              suggestions={doc ? SUGGESTIONS : []}
              onAsk={handleAsk}
              onSourceClick={handleSourceClick}
            />
          </section>
        </div>
        </div>
        </div>
      )}
    </ToolShell>
  )
}
