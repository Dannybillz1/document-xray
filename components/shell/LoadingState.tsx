'use client'
/** Generic shell: loading indicator with optional progress and label. */

type LoadingStateProps = {
  label: string
  /** 0-100; omit for indeterminate. */
  progress?: number
}

export function LoadingState({ label, progress }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-sm text-mist">
      <div className="h-1.5 w-48 overflow-hidden rounded-full bg-panel-2">
        <div
          className={
            progress === undefined
              ? 'h-full w-1/3 animate-pulse rounded-full bg-xray'
              : 'h-full rounded-full bg-xray transition-[width] duration-300'
          }
          style={progress === undefined ? undefined : { width: `${progress}%` }}
        />
      </div>
      <span aria-live="polite">{label}</span>
    </div>
  )
}
