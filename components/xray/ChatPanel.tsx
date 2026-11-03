'use client'
/**
 * Tool-specific: chat column — message list with clickable source citations
 * and copyable answers, starter questions, streaming answer, and input box.
 */
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { motion } from 'framer-motion'
import type { ChatMessage, DocChunk } from '@/lib/xray/types'

export const ASK_INPUT_ID = 'xray-ask-input'

type ChatPanelProps = {
  messages: ChatMessage[]
  streamingText: string | null
  isBusy: boolean
  isBlocked: boolean
  blockedMessage: string | null
  /** All document chunks — used to label citation chips with page numbers. */
  chunks: DocChunk[]
  /** Starter questions shown while the conversation is empty. */
  suggestions: string[]
  onAsk: (question: string) => void
  /** Jump the viewer to a cited passage and re-light its sibling sources. */
  onSourceClick: (
    chunkIds: string[],
    focusChunkId: string,
    highlights?: DocChunk[],
  ) => void
}

function SvgIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="12"
      height="12"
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

export function ChatPanel({
  messages,
  streamingText,
  isBusy,
  isBlocked,
  blockedMessage,
  chunks,
  suggestions,
  onAsk,
  onSourceClick,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('')
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, streamingText])

  const lastAnswerIndex = messages.reduce(
    (found, msg, i) =>
      msg.role === 'assistant' && !msg.error ? i : found,
    -1,
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const question = draft.trim()
    if (!question || isBusy || isBlocked) return
    setDraft('')
    onAsk(question)
  }

  const copyAnswer = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(index)
      window.setTimeout(() => {
        setCopiedIndex((current) => (current === index ? null : current))
      }, 1600)
    } catch {
      // Clipboard unavailable (permissions) — fail silently.
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && streamingText === null && (
          <div className="flex h-full flex-col justify-center gap-7 px-2 py-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-xray">
                Grounded Q&amp;A
              </p>
              <h3 className="mt-2.5 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink">
                Interrogate the document.
              </h3>
              <p className="mt-2.5 text-[13px] leading-relaxed text-mist">
                Every answer cites its evidence — the exact passages light up in
                the viewer the moment the answer lands.
              </p>
            </div>
            {suggestions.length > 0 ? (
              <div className="flex flex-col gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isBusy || isBlocked}
                    onClick={() => onAsk(suggestion)}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-panel px-3.5 py-2.5 text-left text-[13px] text-mist transition-all duration-200 hover:border-xray/40 hover:bg-panel-2 hover:text-ink disabled:opacity-40"
                  >
                    <span>{suggestion}</span>
                    <span className="shrink-0 text-xray opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <SvgIcon>
                        <path d="M7 17 17 7M8 7h9v9" />
                      </SvgIcon>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-fog">
                Load a document to begin.
              </p>
            )}
          </div>
        )}
        {messages.map((msg, i) => {
          const ids = msg.sourceChunkIds ?? []
          return (
            <Fragment key={i}>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={
                msg.role === 'user'
                  ? 'ml-8 rounded-xl rounded-br-sm border border-line bg-panel-2 px-4 py-2.5 text-sm text-ink'
                  : msg.error
                    ? 'mr-8 rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad'
                    : 'mr-8 rounded-xl rounded-bl-sm border border-xray/15 bg-xray-soft px-4 py-2.5 text-sm leading-relaxed text-ink'
              }
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.role === 'assistant' && !msg.error && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-xray/10 pt-2.5">
                  {ids.length > 0 && (
                    <>
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-xray/60">
                        Sources
                      </span>
                      {ids.map((id, n) => {
                        const page = chunks.find((chunk) => chunk.id === id)?.page
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              onSourceClick(ids, id, msg.sourceHighlights)
                            }
                            title={
                              page !== undefined
                                ? `Jump to passage ${n + 1} — page ${page}`
                                : `Jump to passage ${n + 1}`
                            }
                            className="rounded border border-xray/30 bg-xray/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-xray transition-colors hover:bg-xray hover:text-abyss"
                          >
                            {n + 1}
                            {page !== undefined ? ` · p${page}` : ''}
                          </button>
                        )
                      })}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => copyAnswer(msg.content, i)}
                    className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-fog transition-colors hover:text-xray"
                  >
                    {copiedIndex === i ? (
                      <>
                        <SvgIcon>
                          <path d="M20 6 9 17l-5-5" />
                        </SvgIcon>
                        copied
                      </>
                    ) : (
                      <>
                        <SvgIcon>
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </SvgIcon>
                        copy
                      </>
                    )}
                  </button>
                </div>
              )}
            </motion.div>
              {i === lastAnswerIndex && streamingText === null && (
                <p
                  data-testid="next-nudge"
                  className="mr-8 px-1 text-[13px] leading-relaxed text-mist"
                >
                  {ids.length > 0
                    ? 'Next: click a Sources number to see it on the page, or ask something else.'
                    : 'Not found in this PDF. Try asking in different words.'}
                </p>
              )}
            </Fragment>
          )
        })}
        {streamingText !== null && (
          <div className="mr-8 rounded-xl rounded-bl-sm border border-xray/15 bg-xray-soft px-4 py-2.5 text-sm leading-relaxed text-ink">
            {streamingText === '' ? (
              <span className="flex items-center gap-2.5 text-mist">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-xray" />
                Analyzing passages…
              </span>
            ) : (
              <p className="whitespace-pre-wrap">
                {streamingText}
                <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-xray align-middle" />
              </p>
            )}
          </div>
        )}
      </div>
      <form onSubmit={submit} className="shrink-0 border-t border-line bg-panel/60 p-3">
        {isBlocked && blockedMessage && (
          <p className="mb-2 text-xs leading-relaxed text-bad">{blockedMessage}</p>
        )}
        <div className="flex items-center gap-2 rounded-lg border border-line bg-abyss px-3 py-1.5 transition-colors focus-within:border-xray/50">
          <input
            id={ASK_INPUT_ID}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isBlocked ? 'Unavailable' : 'Ask about this document…'}
            aria-label="Ask a question about the document"
            disabled={isBusy || isBlocked}
            maxLength={1000}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-fog disabled:opacity-50"
          />
          <kbd className="hidden shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-fog sm:block">
            /
          </kbd>
          <button
            type="submit"
            aria-label="Send question"
            disabled={isBusy || isBlocked || draft.trim().length === 0}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-xray text-abyss transition-all hover:brightness-110 disabled:opacity-30"
          >
            {isBusy ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-abyss/30 border-t-abyss" />
            ) : (
              <SvgIcon>
                <path d="M12 19V5M5 12l7-7 7 7" />
              </SvgIcon>
            )}
          </button>
        </div>
        <p className="mt-2 px-1 text-[10px] leading-relaxed text-fog">
          Answers are grounded in the document · evidence highlights automatically
        </p>
      </form>
    </div>
  )
}
