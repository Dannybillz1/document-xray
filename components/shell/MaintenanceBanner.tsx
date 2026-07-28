'use client'
/** Generic shell: full-panel maintenance / exhausted-credit block state. */

type MaintenanceBannerProps = {
  title: string
  message: string
}

export function MaintenanceBanner({ title, message }: MaintenanceBannerProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-warn/30 bg-warn/10 text-warn">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M10 9v6M14 9v6" />
        </svg>
      </div>
      <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
        {title}
      </h2>
      <p className="max-w-md text-sm leading-relaxed text-mist">{message}</p>
    </div>
  )
}
