'use client'
/** Tool-specific: "try an example" — bundled demo PDFs fetched from /public. */
import { useState } from 'react'

const EXAMPLES = [
  { file: 'remote-work-policy.pdf', label: 'Remote Work Policy' },
  { file: 'product-launch-brief.pdf', label: 'Product Launch Brief' },
  { file: 'research-summary.pdf', label: 'Research Summary' },
] as const

type ExamplePickerProps = {
  onFile: (file: File) => void
  disabled: boolean
}

export function ExamplePicker({ onFile, disabled }: ExamplePickerProps) {
  const [loading, setLoading] = useState<string | null>(null)

  const pick = async (fileName: string) => {
    setLoading(fileName)
    try {
      const res = await fetch(`/examples/${fileName}`)
      if (!res.ok) throw new Error(`Example fetch failed: ${res.status}`)
      const blob = await res.blob()
      onFile(new File([blob], fileName, { type: 'application/pdf' }))
    } catch {
      // Surfaced by the caller's normal error path if parsing fails; a fetch
      // failure here just resets the button.
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="text-center">
      <p className="mb-3 font-mono text-[10px] tracking-[0.25em] text-paper-faint">
        OR TRY AN EXAMPLE
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example.file}
            onClick={() => pick(example.file)}
            disabled={disabled || loading !== null}
            className="rounded-full border border-ink-border bg-ink-raised px-4 py-1.5 text-[13px] text-paper-dim transition-colors hover:border-accent hover:text-paper disabled:opacity-50"
          >
            {loading === example.file ? 'Loading…' : example.label}
          </button>
        ))}
      </div>
    </div>
  )
}
