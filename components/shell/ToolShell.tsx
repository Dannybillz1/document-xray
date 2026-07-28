/**
 * Generic shell: page chrome shared by every portfolio tool.
 * Pass the tool name/tagline; the body renders between header and footer.
 */
import type { ReactNode } from 'react'
import { CreditMeter } from './CreditMeter'

type ToolShellProps = {
  toolName: string
  tagline: string
  /** Two-digit index of the tool in the portfolio series, e.g. "01". */
  toolIndex?: string
  children: ReactNode
}

export function ToolShell({ toolName, tagline, toolIndex = '01', children }: ToolShellProps) {
  return (
    <div className="flex h-dvh flex-col bg-transparent text-paper">
      <header className="flex shrink-0 items-center justify-between border-b border-ink-border px-6 py-3.5">
        <div className="flex items-baseline gap-4">
          <span className="font-mono text-[11px] tracking-[0.2em] text-accent">
            {toolIndex}
          </span>
          <h1 className="font-display text-xl font-medium tracking-tight">
            {toolName}
          </h1>
          <p className="hidden text-[13px] text-paper-faint md:block">{tagline}</p>
        </div>
        <CreditMeter />
      </header>
      <main className="min-h-0 flex-1">{children}</main>
      <footer className="flex shrink-0 items-center justify-between border-t border-ink-border px-6 py-2.5 text-[11px] text-paper-faint">
        <span>
          Files are processed in your browser and never stored · sessions purge
          after 1 hour
        </span>
        <span className="hidden font-mono tracking-[0.15em] sm:block">
          PORTFOLIO TOOL {toolIndex}/08
        </span>
      </footer>
    </div>
  )
}
