'use client'
/**
 * Tool-specific: animated source highlights over a rendered PDF page.
 * PDF rects use a bottom-left origin; CSS uses top-left, so y is flipped.
 * Chunks with null rects fall back to highlighting the whole page. When the
 * sweep key changes and the page carries highlights, a scanline sweeps the
 * page once — the "x-ray" moment. The citation-focused chunk pulses.
 */
import { motion, AnimatePresence } from 'framer-motion'
import type { DocChunk } from '@/lib/xray/types'

const GLOW_REST = '0 0 0 1px rgba(53, 224, 195, 0.45), 0 0 14px rgba(53, 224, 195, 0.22)'
const GLOW_HOT = '0 0 0 1.5px rgba(53, 224, 195, 0.95), 0 0 26px rgba(53, 224, 195, 0.55)'

type HighlightLayerProps = {
  chunks: DocChunk[]
  scale: number
  cssSize: { width: number; height: number }
  focusedChunkId: string | null
  sweepKey: number
}

export function HighlightLayer({
  chunks,
  scale,
  cssSize,
  focusedChunkId,
  sweepKey,
}: HighlightLayerProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {chunks.length > 0 && (
        <motion.div
          key={`sweep-${sweepKey}`}
          initial={{ top: '-12%', opacity: 0 }}
          animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.1, ease: 'easeInOut', times: [0, 0.12, 0.85, 1] }}
          className="absolute inset-x-0 h-20"
          style={{
            background:
              'linear-gradient(to bottom, transparent, rgba(53, 224, 195, 0.08) 30%, rgba(53, 224, 195, 0.22) 50%, rgba(53, 224, 195, 0.08) 70%, transparent)',
            boxShadow: '0 0 24px rgba(53, 224, 195, 0.25)',
          }}
        />
      )}
      <AnimatePresence>
        {chunks.flatMap((chunk, chunkIndex) => {
          const isFocused = chunk.id === focusedChunkId
          if (chunk.rects === null) {
            return (
              <motion.div
                key={`${chunk.id}-page`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.3 + chunkIndex * 0.1 }}
                className="absolute inset-0 rounded-sm"
                style={{
                  background: 'rgba(53, 224, 195, 0.14)',
                  boxShadow: isFocused
                    ? 'inset 0 0 0 2px rgba(53, 224, 195, 0.95), 0 0 32px rgba(53, 224, 195, 0.4)'
                    : 'inset 0 0 0 1.5px rgba(53, 224, 195, 0.5)',
                }}
              />
            )
          }
          return chunk.rects.map((rect, rectIndex) => {
            const top = cssSize.height - (rect.y + rect.height) * scale
            const baseDelay = 0.35 + chunkIndex * 0.12 + rectIndex * 0.04
            return (
              <motion.div
                key={`${chunk.id}-${rectIndex}`}
                initial={{ opacity: 0, scaleY: 0.3, boxShadow: GLOW_REST }}
                animate={
                  isFocused
                    ? { opacity: 1, scaleY: 1, boxShadow: [GLOW_HOT, GLOW_REST, GLOW_HOT] }
                    : { opacity: 1, scaleY: 1, boxShadow: GLOW_REST }
                }
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.45,
                  delay: baseDelay,
                  ease: 'easeOut',
                  boxShadow: isFocused
                    ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0 }
                    : { duration: 0.45, delay: baseDelay },
                }}
                className="absolute rounded-[3px]"
                style={{
                  left: rect.x * scale - 3,
                  top: top - 3,
                  width: rect.width * scale + 6,
                  height: rect.height * scale + 6,
                  transformOrigin: 'center',
                  background: 'rgba(53, 224, 195, 0.30)',
                }}
              />
            )
          })
        })}
      </AnimatePresence>
    </div>
  )
}
