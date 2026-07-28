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
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.25em] text-fog">
        Or x-ray an example
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((example, i) => (
          <button
            key={example.file}
            type="button"
            onClick={() => pick(example.file)}
            disabled={disabled || loading !== null}
            className="rounded-full border border-line bg-panel px-4 py-1.5 text-[13px] text-mist transition-colors hover:border-xray/50 hover:text-ink disabled:opacity-50"
          >
            <span className="mr-1.5 font-mono text-[10px] text-xray">0{i + 1}</span>
            {loading === example.file ? 'Loading…' : example.label}
          </button>
        ))}
      </div>
    </div>
  )
}
