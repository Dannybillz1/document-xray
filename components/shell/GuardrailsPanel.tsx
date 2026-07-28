'use client'
/**
 * Generic shell: a public, plain-English statement of the limits and
 * safeguards this tool runs under, as a dropdown anchored under its trigger
 * in the top nav.
 *
 * The numbers come from /api/status, which reports the same constants the
 * server actually enforces — so what a visitor reads here can never drift
 * from what the guards apply. Tool-specific rules (file types, size caps)
 * are passed in by the page.
 */
import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useToolStatus } from './status'

export type GuardrailRule = { label: string; detail: string }

type GuardrailsPanelProps = {
  /** Tool-specific rules, e.g. accepted file types and size caps. */
  extraRules?: GuardrailRule[]
}

function Section({ title, rules }: { title: string; rules: GuardrailRule[] }) {
  return (
    <section>
      <h3 className="font-mono text-[10px] uppercase tracking-[0.22em] text-xray">
        {title}
      </h3>
      <dl className="mt-2.5 space-y-2.5">
        {rules.map((rule) => (
          <div key={rule.label}>
            <dt className="text-[12.5px] font-medium leading-snug text-ink">
              {rule.label}
            </dt>
            <dd className="mt-0.5 text-[11.5px] leading-relaxed text-mist">
              {rule.detail}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function GuardrailsPanel({ extraRules = [] }: GuardrailsPanelProps) {
  const [open, setOpen] = useState(false)
  const { status } = useToolStatus()
  const wrapRef = useRef<HTMLDivElement>(null)

  // Close on Escape or a click anywhere outside the dropdown.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const limits = status?.limits
  const costRules: GuardrailRule[] = [
    {
      label: `${limits?.dailyCap ?? '—'} answers per day, globally`,
      detail:
        'A hard ceiling across all visitors. Once reached the tool stops — no further model calls until it resets at midnight UTC.',
    },
    {
      label: `${limits?.asksPerHour ?? '—'} questions per hour, per visitor`,
      detail:
        'Enforced server-side by IP, so no single visitor can drain the daily budget.',
    },
    {
      label: `${limits?.uploadsPerHour ?? '—'} documents per hour, per visitor`,
      detail: 'Limits how much work any one visitor can queue up.',
    },
    {
      label: 'Prepaid credit, with a kill switch',
      detail:
        'Charged only after an answer completes. When it runs out — or the tool is switched off — requests are refused before any paid API is contacted.',
    },
  ]

  const privacyRules: GuardrailRule[] = [
    {
      label: 'Your file never leaves your browser',
      detail:
        'Parsing, chunking, embedding and retrieval all run locally. Only the few passages relevant to your question are sent, so the answer can be written.',
    },
    {
      label: 'Nothing is stored',
      detail:
        'No file, extracted text or chat history is persisted anywhere. Everything is held in memory and purged after one hour.',
    },
    {
      label: 'No document content in logs',
      detail:
        'Server logs record metadata only — counts, timings, success or failure — never your text.',
    },
  ]

  const securityRules: GuardrailRule[] = [
    {
      label: 'API keys are server-side only',
      detail:
        'Credentials are read exclusively inside API routes, never exposed to the browser or the client bundle.',
    },
    {
      label: 'Document text is treated as untrusted',
      detail:
        'An uploaded PDF can contain text aimed at the model. Passages are fenced and labelled as data, and instructions found inside them are ignored.',
    },
    {
      label: 'Bounded input and output',
      detail:
        'Question length, passage count and generated length are all capped, so no single request can run up an unbounded cost.',
    },
  ]

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-xray transition-colors ${
          open
            ? 'border-xray/50 bg-xray-soft'
            : 'border-line bg-panel hover:border-xray/40 hover:bg-xray-soft'
        }`}
      >
        <span className="sm:hidden">Limits</span>
        <span className="hidden sm:inline">Limits &amp; safeguards</span>
        <svg
          width="9"
          height="9"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="dialog"
            aria-label="Limits and safeguards"
            // Anchored under the trigger, right-aligned, and clamped to the
            // space actually below the header so it can never overflow the
            // viewport — long content scrolls inside instead.
            className="absolute right-0 top-[calc(100%+10px)] z-50 flex max-h-[min(32rem,calc(100dvh-5rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl"
          >
            <header className="shrink-0 border-b border-line px-4 py-3">
              <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">
                Limits &amp; safeguards
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-mist">
                A public demo on a prepaid budget. Every limit is enforced
                server-side; the figures below are read live from the values
                the code applies.
              </p>
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <Section title="Cost controls" rules={costRules} />
              <Section title="Privacy" rules={privacyRules} />
              <Section title="Security" rules={securityRules} />
              {extraRules.length > 0 && (
                <Section title="What it accepts" rules={extraRules} />
              )}
            </div>

            <footer className="shrink-0 border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-fog">
              Checks run in a fixed order on every paid request: kill switch →
              rate limit → daily cap → credit. The model is contacted only once
              all four pass.
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
