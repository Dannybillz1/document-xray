'use client'
/**
 * Tool-specific: a recorded sample result. Static text only: no upload, no AI
 * call, no credit used. It shows what a finished answer looks like, then hands
 * the visitor back to their own PDF.
 */

type ExampleResultProps = {
  onClose: () => void
}

export function ExampleResult({ onClose }: ExampleResultProps) {
  return (
    <div
      role="region"
      aria-label="Example result"
      data-testid="example-result"
      className="absolute inset-0 z-10 overflow-y-auto bg-abyss"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <p className="text-sm leading-relaxed text-mist">
          <span className="mr-2 rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-warn">
            Example
          </span>
          This is a saved sample. Nothing was uploaded and no question was used up.
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <section aria-label="Sample page" className="rounded-xl border border-line bg-panel p-4 sm:p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-fog">
              Your PDF · page 2
            </p>
            <h3 className="mt-2 font-display text-base font-semibold text-ink">
              Remote Work Policy
            </h3>
            <div className="mt-3 space-y-3 text-[13px] leading-relaxed text-mist">
              <p>
                All staff may work from home when their role allows it. Equipment
                is supplied by the company.
              </p>
              <p>
                <mark
                  data-testid="example-highlight"
                  className="rounded bg-xray/25 px-0.5 text-ink ring-1 ring-xray/50"
                >
                  Employees may work from home up to three days per week, with
                  their manager&apos;s approval.
                </mark>{' '}
                Core hours are 10:00 to 15:00 on every working day.
              </p>
              <p>
                Expenses for home internet are reimbursed up to $40 a month.
              </p>
            </div>
          </section>

          <section aria-label="Sample question and answer" className="flex flex-col gap-3">
            <div className="ml-8 rounded-xl rounded-br-sm border border-line bg-panel-2 px-4 py-2.5 text-sm text-ink">
              How many days a week can I work from home?
            </div>
            <div className="mr-8 rounded-xl rounded-bl-sm border border-xray/15 bg-xray-soft px-4 py-2.5 text-sm leading-relaxed text-ink">
              <p>Up to three days a week, as long as your manager approves [1].</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-xray/10 pt-2.5">
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-xray/60">
                  Sources
                </span>
                <span className="rounded border border-xray/30 bg-xray/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-xray">
                  1 · p2
                </span>
              </div>
            </div>
            <p className="px-1 text-[13px] leading-relaxed text-mist">
              The highlighted sentence on the page is where the answer came from.
            </p>
            <button
              type="button"
              onClick={onClose}
              data-testid="example-back"
              className="self-start rounded-full bg-xray px-5 py-2 text-sm font-medium text-abyss transition-all hover:brightness-110"
            >
              Back to my own PDF
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
