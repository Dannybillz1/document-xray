'use client'
/**
 * Generic shell: "demo credit remaining" indicator, driven by /api/status.
 */
import { useToolStatus } from './status'

function Chip({
  tone,
  children,
}: {
  tone: 'ok' | 'warn' | 'bad' | 'muted'
  children: React.ReactNode
}) {
  const tones = {
    ok: 'border-good/30 text-good',
    warn: 'border-accent/40 text-accent',
    bad: 'border-bad/40 text-bad',
    muted: 'border-ink-border text-paper-faint',
  } as const
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border bg-ink-raised px-3 py-1 font-mono text-[11px] tracking-wide ${tones[tone]}`}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

export function CreditMeter() {
  const { status } = useToolStatus()

  if (!status) return <Chip tone="muted">checking credit…</Chip>
  if (!status.enabled) return <Chip tone="warn">maintenance</Chip>

  const creditGone = status.creditRemaining !== null && status.creditRemaining <= 0
  if (creditGone || status.dailyRemaining <= 0) {
    return <Chip tone="bad">demo credit exhausted</Chip>
  }
  return (
    <Chip tone="ok">
      {status.creditRemaining !== null
        ? `credit ${status.creditRemaining}`
        : 'credit ok'}
      <span className="text-paper-faint">·</span>
      {status.dailyRemaining}/{status.dailyCap} today
    </Chip>
  )
}
