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
import { LoadingState } from '@/components/shell/LoadingState'
import { MaintenanceBanner } from '@/components/shell/MaintenanceBanner'
import { useToolStatus } from '@/components/shell/status'
import { UploadDropzone } from '@/components/xray/UploadDropzone'
import { PdfViewer } from '@/components/xray/PdfViewer'
import { ChatPanel } from '@/components/xray/ChatPanel'
import { AppError, ERROR_MESSAGES } from '@/lib/shell/errors'
import { openPdf, extractText } from '@/lib/xray/pdf-extract'
import { chunkDocument } from '@/lib/xray/chunker'
import { EmbeddingEngine } from '@/lib/xray/embeddings'
import { topKSimilar } from '@/lib/xray/similarity'
import type { ChatMessage, DocChunk, ExtractedDocument } from '@/lib/xray/types'

const SESSION_TTL_MS = 60 * 60 * 1000

type Phase =
  | { name: 'idle' }
  | { name: 'processing'; label: string; progress?: number }
  | { name: 'ready' }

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

  const engineRef = useRef<EmbeddingEngine | null>(null)
  const purgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const getEngine = () => {
    if (!engineRef.current) engineRef.current = new EmbeddingEngine()
    return engineRef.current
  }

  // Ephemeral processing: purge everything after 1 hour or on unload.
  const purgeSession = useCallback((showExpiry: boolean) => {
    engineRef.current?.dispose()
    engineRef.current = null
    setDoc((current) => {
      current?.pdf.loadingTask.destroy().catch(() => undefined)
      return null
    })
    setMessages([])
    setStreamingText(null)
    setHighlighted([])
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

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      setMessages([])
      setHighlighted([])
      try {
        // Server-enforced upload limit (3/h) — the file itself never leaves
        // the browser; this only obtains permission to process another one.
        setPhase({ name: 'processing', label: 'Checking availability…' })
        const ticket = await fetch('/api/upload-ticket', { method: 'POST' })
        if (!ticket.ok) {
          const json = await ticket.json().catch(() => null)
          throw new Error(json?.error ?? 'Upload limit reached. Try again later.')
        }

        setPhase({ name: 'processing', label: 'Reading PDF…' })
        const { pdf } = await openPdf(file)
        const extracted = await extractText(pdf, file.name, (page, total) =>
          setPhase({
            name: 'processing',
            label: `Extracting text — page ${page}/${total}`,
            progress: Math.round((page / total) * 100),
          }),
        )
        const chunks = chunkDocument(extracted.items)

        setPhase({
          name: 'processing',
          label: 'Loading embedding model (first run downloads ~25 MB)…',
        })
        const engine = getEngine()
        const stopModelProgress = engine.onModelProgress((pct) =>
          setPhase({
            name: 'processing',
            label: 'Downloading embedding model…',
            progress: pct,
          }),
        )
        const vectors = await engine.embed(
          chunks.map((chunk) => chunk.text),
          ({ done, total }) => {
            if (done !== undefined && total !== undefined) {
              setPhase({
                name: 'processing',
                label: `Indexing passages — ${done}/${total}`,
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
              } else if (typeof payload.error === 'string') {
                throw new Error(payload.error)
              }
            }
          }
        }

        const usedChunks = doc.chunks.filter((chunk) =>
          usedChunkIds.includes(chunk.id),
        )
        setStreamingText(null)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: answer.trim() || 'No answer was returned.',
            sourceChunkIds: usedChunks.map((chunk) => chunk.id),
          },
        ])
        // Hero moment: light up the sources and scroll to the first.
        setHighlighted(usedChunks)
        setHighlightKey((key) => key + 1)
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
    >
      {toolDisabled ? (
        <MaintenanceBanner
          title="Down for maintenance"
          message={ERROR_MESSAGES.MAINTENANCE}
        />
      ) : (
        <div className="flex h-full flex-col md:flex-row">
          <section
            aria-label="Document viewer"
            className="min-h-0 flex-1 border-b border-ink-border md:border-b-0 md:border-r"
          >
            {doc ? (
              <PdfViewer
                pdf={doc.pdf}
                pageSizes={doc.extracted.pageSizes}
                highlightedChunks={highlighted}
                highlightKey={highlightKey}
              />
            ) : (
              <div className="flex h-full flex-col overflow-y-auto">
                {error && (
                  <div className="p-4 pb-0">
                    <ErrorState message={error} onDismiss={() => setError(null)} />
                  </div>
                )}
                {phase.name === 'processing' ? (
                  <div className="flex flex-1 items-center justify-center">
                    <LoadingState label={phase.label} progress={phase.progress} />
                  </div>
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
            className="flex h-2/5 flex-col md:h-auto md:w-[420px]"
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
              onAsk={handleAsk}
            />
          </section>
        </div>
      )}
    </ToolShell>
  )
}
