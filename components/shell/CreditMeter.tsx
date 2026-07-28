'use client'
/**
 * Generic shell: "demo credit remaining" indicator, driven by /api/status.
 */
import type { ReactNode } from 'react'
import { useToolStatus } from './status'

type Tone = 'ok' | 'warn' | 'bad' | 'muted'

function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    ok: 'border-xray/30 text-xray',
    warn: 'border-warn/40 text-warn',
    bad: 'border-bad/40 text-bad',
    muted: 'border-line text-fog',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border bg-panel px-3 py-1 font-mono text-[11px] tracking-wide ${tones[tone]}`}
    >
      {tone === 'ok' ? (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-50" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      ) : (
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {children}
    </span>
  )
}

export function CreditMeter() {
  const { status } = useToolStatus()

  if (!status) return <Chip tone="muted">checking credit…</Chip>
  if (!status.enabled) return <Chip tone="warn">maintenance</Chip>

  const credit = status.creditRemaining
  const creditGone = credit !== null && credit <= 0
  if (creditGone || status.dailyRemaining <= 0) {
    return <Chip tone="bad">demo credit exhausted</Chip>
  }

  const low = (credit !== null && credit <= 10) || status.dailyRemaining <= 5
  return (
    <Chip tone={low ? 'warn' : 'ok'}>
      {credit !== null ? `credit ${credit}` : 'credit ok'}
      {/* The daily figure is detail, not headline — dropped on narrow screens
          so the chip never overflows the header. It stays in the panel. */}
      <span className="hidden items-center gap-1.5 sm:inline-flex">
        <span className="opacity-50">·</span>
        {status.dailyRemaining}/{status.dailyCap} today
      </span>
    </Chip>
  )
}
