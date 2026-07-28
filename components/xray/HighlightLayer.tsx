'use client'
/**
 * Tool-specific: animated source highlights over a rendered PDF page.
 * PDF rects use a bottom-left origin; CSS uses top-left, so y is flipped.
 * Chunks with null rects fall back to highlighting the whole page.
 */
import { motion, AnimatePresence } from 'framer-motion'
import type { DocChunk } from '@/lib/xray/types'

type HighlightLayerProps = {
  chunks: DocChunk[]
  scale: number
  cssSize: { width: number; height: number }
}

export function HighlightLayer({ chunks, scale, cssSize }: HighlightLayerProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence>
        {chunks.flatMap((chunk, chunkIndex) => {
          if (chunk.rects === null) {
            return (
              <motion.div
                key={`${chunk.id}-page`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, delay: chunkIndex * 0.12 }}
                className="absolute inset-0 rounded-sm bg-amber-300/25 ring-2 ring-amber-400/70"
              />
            )
          }
          return chunk.rects.map((rect, rectIndex) => {
            const pageHeightCss = cssSize.height
            const top = pageHeightCss - (rect.y + rect.height) * scale
            return (
              <motion.div
                key={`${chunk.id}-${rectIndex}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.45,
                  delay: chunkIndex * 0.12 + rectIndex * 0.03,
                  ease: 'easeOut',
                }}
                className="absolute rounded-sm bg-amber-300/35 ring-1 ring-amber-400/60"
                style={{
                  left: rect.x * scale - 2,
                  top: top - 2,
                  width: rect.width * scale + 4,
                  height: rect.height * scale + 4,
                }}
              />
            )
          })
        })}
      </AnimatePresence>
    </div>
  )
}
