'use client'
/** Tool-specific: chat column — message list, streaming answer, input box. */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import type { ChatMessage } from '@/lib/xray/types'

type ChatPanelProps = {
  messages: ChatMessage[]
  streamingText: string | null
  isBusy: boolean
  isBlocked: boolean
  blockedMessage: string | null
  onAsk: (question: string) => void
}

export function ChatPanel({
  messages,
  streamingText,
  isBusy,
  isBlocked,
  blockedMessage,
  onAsk,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, streamingText])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const question = draft.trim()
    if (!question || isBusy || isBlocked) return
    setDraft('')
    onAsk(question)
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && !streamingText && (
          <p className="pt-10 text-center text-sm leading-relaxed text-paper-faint">
            Ask anything about the document. Answers cite the exact passages
            they came from — watch them light up in the viewer.
          </p>
        )}
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={
              msg.role === 'user'
                ? 'ml-8 rounded-xl rounded-br-sm border border-ink-border bg-ink-raised px-4 py-2.5 text-sm text-paper'
                : msg.error
                  ? 'mr-8 rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad'
                  : 'mr-8 rounded-xl rounded-bl-sm bg-accent-soft px-4 py-2.5 text-sm leading-relaxed text-paper'
            }
          >
            <p className="whitespace-pre-wrap">{msg.content}</p>
            {msg.sourceChunkIds && msg.sourceChunkIds.length > 0 && (
              <p className="mt-2 font-mono text-[10px] tracking-wide text-accent">
                {msg.sourceChunkIds.length} source passage
                {msg.sourceChunkIds.length > 1 ? 's' : ''} highlighted
              </p>
            )}
          </motion.div>
        ))}
        {streamingText !== null && (
          <div className="mr-8 rounded-xl rounded-bl-sm bg-accent-soft px-4 py-2.5 text-sm leading-relaxed text-paper">
            <p className="whitespace-pre-wrap">
              {streamingText}
              <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle" />
            </p>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="shrink-0 border-t border-ink-border p-3">
        {isBlocked && blockedMessage && (
          <p className="mb-2 text-xs text-bad">{blockedMessage}</p>
        )}
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isBlocked ? 'Unavailable' : 'Ask about this document…'}
            disabled={isBusy || isBlocked}
            maxLength={1000}
            className="min-w-0 flex-1 rounded-lg border border-ink-border bg-ink-raised px-3.5 py-2 text-sm text-paper outline-none placeholder:text-paper-faint focus:border-accent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isBusy || isBlocked || draft.trim().length === 0}
            className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink transition-colors hover:brightness-110 disabled:opacity-40"
          >
            {isBusy ? '…' : 'Ask'}
          </button>
        </div>
      </form>
    </div>
  )
}
