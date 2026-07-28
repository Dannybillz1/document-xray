'use client'
/** Tool-specific: drag-and-drop / click upload zone plus example picker. */
import { useRef, useState, type DragEvent } from 'react'
import { ExamplePicker } from './ExamplePicker'

type UploadDropzoneProps = {
  onFile: (file: File) => void
  disabled: boolean
}

export function UploadDropzone({ onFile, disabled }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 p-8">
      <div className="max-w-lg text-center">
        <h2 className="font-display text-4xl font-light leading-tight text-paper">
          Ask a document.
          <br />
          <em className="text-accent">See where the answer lives.</em>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-paper-dim">
          Upload a PDF and ask anything — the answer streams in while the exact
          source passages light up in the page itself.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a PDF"
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group flex w-full max-w-md cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed px-8 py-10 text-center transition-all duration-300 ${
          isDragging
            ? 'border-accent bg-accent-soft'
            : 'border-ink-border bg-ink-raised/60 hover:border-paper-faint hover:bg-ink-raised'
        } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <span className="font-mono text-[11px] tracking-[0.25em] text-accent">
          DROP A PDF
        </span>
        <p className="text-sm text-paper-dim">or click to browse</p>
        <p className="mt-2 text-xs text-paper-faint">
          Text-layer PDFs · max 10 MB · max 50 pages · processed in your
          browser, never uploaded
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onFile(file)
            e.target.value = ''
          }}
        />
      </div>
      <ExamplePicker onFile={onFile} disabled={disabled} />
    </div>
  )
}
