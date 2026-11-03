'use client'
/** Tool-specific: drag-and-drop / click upload zone plus example picker. */
import { useRef, useState, type DragEvent } from 'react'
import { motion } from 'framer-motion'
import { ExamplePicker } from './ExamplePicker'

type UploadDropzoneProps = {
  onFile: (file: File) => void
  disabled: boolean
}

function ScanGlyph() {
  return (
    <div className="relative h-16 w-12 overflow-hidden rounded-md border border-edge bg-panel shadow-[0_0_30px_rgba(53,224,195,0.08)]">
      <div className="space-y-1.5 p-2.5">
        <div className="h-1 w-full rounded-full bg-edge" />
        <div className="h-1 w-4/5 rounded-full bg-edge" />
        <div className="h-1 w-full rounded-full bg-edge" />
        <div className="h-1 w-3/5 rounded-full bg-edge" />
        <div className="h-1 w-full rounded-full bg-edge" />
      </div>
      <motion.div
        animate={{ top: ['-25%', '115%'] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-x-0 h-3 bg-xray/40 blur-[2px]"
      />
    </div>
  )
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

  const cornerBase = 'absolute h-4 w-4 transition-colors duration-300'
  const cornerColor = isDragging
    ? 'border-xray'
    : 'border-edge group-hover:border-xray/70'

  return (
    // `my-auto` on the content rather than `justify-center` on the scroller:
    // a centred flex child taller than its container overflows in both
    // directions and the top becomes unreachable on short viewports.
    <div className="h-full overflow-y-auto p-5 sm:p-8">
      <div className="my-auto flex min-h-full flex-col items-center justify-center gap-5 sm:gap-12">
      <div className="max-w-xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-xray">
          Client-side RAG · nothing leaves your browser
        </p>
        <h2 className="mt-3 font-display text-3xl sm:mt-5 sm:text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
          Interrogate a PDF.
          <br />
          <span className="text-xray">Watch the evidence glow.</span>
        </h2>
        <p className="mx-auto mt-5 hidden max-w-md text-sm sm:block leading-relaxed text-mist">
          Ask anything about a document — the answer streams in while the exact
          source passages light up on the page. Parsing, embedding, and
          retrieval all happen locally.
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
        className={`group relative flex w-full max-w-md cursor-pointer flex-col items-center gap-4 rounded-2xl border border-dashed px-8 py-6 text-center sm:py-10 transition-all duration-300 ${
          isDragging
            ? 'border-xray bg-xray-soft'
            : 'border-line bg-panel/60 hover:border-edge hover:bg-panel'
        } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <span aria-hidden="true" className={`${cornerBase} left-0 top-0 rounded-tl-2xl border-l-2 border-t-2 ${cornerColor}`} />
        <span aria-hidden="true" className={`${cornerBase} right-0 top-0 rounded-tr-2xl border-r-2 border-t-2 ${cornerColor}`} />
        <span aria-hidden="true" className={`${cornerBase} bottom-0 left-0 rounded-bl-2xl border-b-2 border-l-2 ${cornerColor}`} />
        <span aria-hidden="true" className={`${cornerBase} bottom-0 right-0 rounded-br-2xl border-b-2 border-r-2 ${cornerColor}`} />

        <ScanGlyph />
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-xray">
            {isDragging ? 'Release to x-ray' : 'Drop a PDF'}
          </p>
          <p className="mt-1.5 text-sm text-mist">or click to browse</p>
        </div>
        <p className="text-xs leading-relaxed text-fog">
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
    </div>
  )
}
