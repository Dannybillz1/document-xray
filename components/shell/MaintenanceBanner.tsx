'use client'
/** Generic shell: full-panel maintenance / exhausted-credit block state. */

type MaintenanceBannerProps = {
  title: string
  message: string
}

export function MaintenanceBanner({ title, message }: MaintenanceBannerProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
      <h2 className="font-display text-2xl font-medium text-paper">{title}</h2>
      <p className="max-w-md text-sm text-paper-dim">{message}</p>
    </div>
  )
}
