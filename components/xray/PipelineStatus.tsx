'use client'
/**
 * Tool-specific: visible processing pipeline shown while a PDF is parsed,
 * chunked, and embedded — every stage runs locally in the browser.
 */
import { motion } from 'framer-motion'

export type PipelineStepDef = { key: string; label: string }

type PipelineStatusProps = {
  steps: readonly PipelineStepDef[]
  currentKey: string
  detail?: string
  progress?: number
}

type StepState = 'done' | 'active' | 'pending'

function StepMarker({ state, index }: { state: StepState; index: number }) {
  if (state === 'done') {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-xray/15 text-xray">
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
    )
  }
  if (state === 'active') {
    return (
      <span className="flex h-5 w-5 items-center justify-center">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-xray" />
      </span>
    )
  }
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line font-mono text-[9px] text-fog">
      {index + 1}
    </span>
  )
}

export function PipelineStatus({ steps, currentKey, detail, progress }: PipelineStatusProps) {
  const found = steps.findIndex((step) => step.key === currentKey)
  const currentIndex = found === -1 ? 0 : found

  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 p-8">
      <div className="text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-xray">
          Preparing document
        </p>
        <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
          Building the x-ray
        </h2>
        <p className="mt-2 text-sm text-mist">
          Parsing, chunking, and embedding — entirely on your machine.
        </p>
      </div>

      <div className="w-full max-w-sm">
        <ol className="space-y-1">
          {steps.map((step, i) => {
            const state: StepState =
              i < currentIndex ? 'done' : i === currentIndex ? 'active' : 'pending'
            return (
              <motion.li
                key={step.key}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${
                  state === 'active' ? 'bg-panel ring-1 ring-line' : ''
                }`}
              >
                <StepMarker state={state} index={i} />
                <span
                  className={`text-sm ${
                    state === 'active'
                      ? 'font-medium text-ink'
                      : state === 'done'
                        ? 'text-mist'
                        : 'text-fog'
                  }`}
                >
                  {step.label}
                </span>
                {state === 'active' && detail && (
                  <span className="ml-auto font-mono text-[10px] tabular-nums text-fog">
                    {detail}
                  </span>
                )}
              </motion.li>
            )
          })}
        </ol>
        <div className="mt-5 flex items-center gap-3 px-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-panel-2">
            <div
              className={
                progress === undefined
                  ? 'h-full w-1/3 animate-pulse rounded-full bg-xray'
                  : 'h-full rounded-full bg-xray transition-[width] duration-300'
              }
              style={progress === undefined ? undefined : { width: `${progress}%` }}
            />
          </div>
          <span
            aria-live="polite"
            className="w-8 text-right font-mono text-[10px] tabular-nums text-fog"
          >
            {progress === undefined ? '' : `${progress}%`}
          </span>
        </div>
      </div>
    </div>
  )
}
