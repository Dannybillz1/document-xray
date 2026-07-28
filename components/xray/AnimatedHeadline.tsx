'use client'
/** Landing headline: a single x-ray scanline sweeps left→right, revealing the
 *  headline behind it; the word "glow" blooms as the beam passes, then idles
 *  with a slow breathing glow. Plays once, lands in ~1.6s. */
import { motion, useReducedMotion } from 'framer-motion'

/** Shared easing for the scan sweep and the clip reveal so they stay in sync. */
const SCAN_EASE: [number, number, number, number] = [0.6, 0, 0.3, 1]
const SCAN_DURATION = 1.15
const SCAN_DELAY = 0.15

const GLOW_NONE = '0 0 0 rgba(53, 224, 195, 0)'
const GLOW_PEAK =
  '0 0 24px rgba(53, 224, 195, 0.95), 0 0 72px rgba(53, 224, 195, 0.55)'
/** Must match the 0%/100% keyframe of xray-headline-breathe below. */
const GLOW_SETTLE =
  '0 0 12px rgba(53, 224, 195, 0.35), 0 0 34px rgba(53, 224, 195, 0.18)'

export function AnimatedHeadline() {
  const reduce = useReducedMotion()

  return (
    <motion.h2
      initial={reduce ? false : { clipPath: 'inset(0% 100% 0% 0%)' }}
      animate={reduce ? undefined : { clipPath: 'inset(0% 0% 0% 0%)' }}
      transition={{
        duration: SCAN_DURATION,
        delay: SCAN_DELAY,
        ease: SCAN_EASE,
      }}
      className="relative mx-auto mt-5 w-fit font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl"
    >
      <style>{`
        @keyframes xray-headline-breathe {
          0%, 100% { text-shadow: ${GLOW_SETTLE}; }
          50% { text-shadow: 0 0 18px rgba(53, 224, 195, 0.55), 0 0 52px rgba(53, 224, 195, 0.28); }
        }
        .xray-glow-breathe {
          animation: xray-headline-breathe 4.5s ease-in-out 1.9s infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .xray-glow-breathe { animation: none; }
        }
      `}</style>

      Interrogate a PDF.
      <br />
      <span className="text-xray">
        Watch the evidence{' '}
        <motion.span
          style={{ textShadow: GLOW_SETTLE }}
          initial={reduce ? false : { textShadow: GLOW_NONE }}
          animate={
            reduce
              ? undefined
              : { textShadow: [GLOW_NONE, GLOW_PEAK, GLOW_SETTLE] }
          }
          transition={{ duration: 0.65, delay: 0.95, times: [0, 0.45, 1] }}
          className="xray-glow-breathe"
        >
          glow.
        </motion.span>
      </span>

      {!reduce && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <motion.div
            initial={{ left: '-10%', opacity: 0 }}
            animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
            transition={{
              left: {
                duration: SCAN_DURATION,
                delay: SCAN_DELAY,
                ease: SCAN_EASE,
              },
              opacity: {
                duration: SCAN_DURATION,
                delay: SCAN_DELAY,
                times: [0, 0.06, 0.9, 1],
                ease: 'linear',
              },
            }}
            className="absolute bottom-[-8%] top-[-8%] w-12"
          >
            {/* soft halo around the beam */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-xray/25 to-transparent blur-[6px]" />
            {/* bright scan core */}
            <div className="absolute bottom-0 left-1/2 top-0 w-[2px] -translate-x-1/2 bg-xray/90 shadow-[0_0_18px_rgba(53,224,195,0.9)]" />
          </motion.div>
        </div>
      )}
    </motion.h2>
  )
}
