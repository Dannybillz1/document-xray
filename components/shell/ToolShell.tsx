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
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-abyss/80 px-3 py-2.5 backdrop-blur sm:gap-4 sm:px-5 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3.5">
          <BrandStamp
            size={28}
            label="DTO"
            className="shrink-0 text-ink sm:h-[34px] sm:w-[34px]"
          />
          <span className="hidden font-mono text-[11px] font-medium tracking-[0.2em] text-xray sm:inline">
            [{toolIndex}]
          </span>
          <h1 className="truncate font-display text-base font-semibold tracking-tight text-ink sm:text-lg">
            {toolName}
          </h1>
          <span aria-hidden="true" className="hidden h-3.5 w-px shrink-0 bg-line lg:block" />
          <p className="hidden truncate text-[13px] text-fog lg:block">{tagline}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <GuardrailsPanel extraRules={guardrails} />
          <span aria-hidden="true" className="hidden h-3.5 w-px bg-line sm:block" />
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
