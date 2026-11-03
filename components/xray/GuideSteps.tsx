'use client'
/**
 * Tool-specific: first-time guide. Three plain steps that are always visible
 * above the main screen, plus the toggle for the recorded example.
 * The words match the labels the visitor sees on screen.
 */

const STEPS = [
  'Drop a PDF in the box, or click it.',
  'Type a question and send it.',
  'See where the answer came from.',
] as const

type GuideStepsProps = {
  exampleOpen: boolean
  onToggleExample: () => void
}

export function GuideSteps({ exampleOpen, onToggleExample }: GuideStepsProps) {
  return (
    <nav
      aria-label="How to use this tool"
      data-testid="guide-steps"
      className="flex shrink-0 flex-col gap-2 border-b border-line bg-panel/50 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <ol className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-2.5 text-sm text-ink">
            <span
              aria-hidden="true"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-xray/40 bg-xray-soft font-mono text-[11px] text-xray"
            >
              {i + 1}
            </span>
            <span>
              <span className="sr-only">Step {i + 1}: </span>
              {step}
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={onToggleExample}
        data-testid="example-toggle"
        className="shrink-0 self-start rounded-full border border-xray/40 bg-xray-soft px-4 py-1.5 text-sm font-medium text-xray transition-colors hover:bg-xray hover:text-abyss sm:self-auto"
      >
        {exampleOpen ? 'Back to my own PDF' : 'Show me an example'}
      </button>
    </nav>
  )
}
