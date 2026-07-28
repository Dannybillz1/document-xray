/**
 * Generic shell: page chrome shared by every portfolio tool.
 * Pass the tool name/tagline; the body renders between header and footer.
 * Optional shortcut hints are displayed in the footer.
 */
import type { ReactNode } from 'react'
import { CreditMeter } from './CreditMeter'
import { BrandStamp, BrandSignature } from './BrandStamp'
import { GuardrailsPanel, type GuardrailRule } from './GuardrailsPanel'

export type ShellShortcut = { keys: string; label: string }

type ToolShellProps = {
  toolName: string
  tagline: string
  /** Two-digit index of the tool in the portfolio series, e.g. "01". */
  toolIndex?: string
  /** Keyboard shortcut hints shown in the footer. */
  shortcuts?: ShellShortcut[]
  /** Tool-specific rules listed in the public Limits & safeguards panel. */
  guardrails?: GuardrailRule[]
  children: ReactNode
}

export function ToolShell({
  toolName,
  tagline,
  toolIndex = '01',
  shortcuts = [],
  guardrails = [],
  children,
}: ToolShellProps) {
  return (
    <div className="flex h-dvh flex-col bg-transparent text-ink">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line bg-abyss/80 px-5 py-3 backdrop-blur">
        <div className="flex min-w-0 items-baseline gap-3.5">
          <BrandStamp size={34} label="DTO" className="self-center text-ink" />
          <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-xray">
            [{toolIndex}]
          </span>
          <h1 className="font-display text-lg font-semibold tracking-tight text-ink">
            {toolName}
          </h1>
          <span aria-hidden="true" className="hidden h-3.5 w-px self-center bg-line md:block" />
          <p className="hidden truncate text-[13px] text-fog md:block">{tagline}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <GuardrailsPanel extraRules={guardrails} />
          <span aria-hidden="true" className="h-3.5 w-px bg-line" />
          <CreditMeter />
        </div>
      </header>
      <main className="min-h-0 flex-1">{children}</main>
      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line bg-abyss/80 px-5 py-2 text-[11px] text-fog">
        <span className="truncate">
          Processed in your browser · never uploaded · sessions purge after 1 hour
        </span>
        <span className="hidden shrink-0 items-center gap-3.5 lg:flex">
          {shortcuts.map((shortcut) => (
            <span key={shortcut.keys} className="flex items-center gap-1.5">
              <kbd className="rounded border border-line bg-panel px-1.5 py-px font-mono text-[10px] text-mist">
                {shortcut.keys}
              </kbd>
              <span>{shortcut.label}</span>
            </span>
          ))}
          {shortcuts.length > 0 && (
            <span aria-hidden="true" className="h-3 w-px bg-line" />
          )}
          <span className="font-mono tracking-[0.15em]">TOOL {toolIndex}/08</span>
          <span aria-hidden="true" className="h-3 w-px bg-line" />
          <BrandSignature className="text-mist" />
        </span>
      </footer>
    </div>
  )
}
