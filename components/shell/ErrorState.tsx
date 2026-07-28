'use client'
/** Generic shell: dismissible inline error banner. */
import { motion } from 'framer-motion'

type ErrorStateProps = {
  message: string
  onDismiss?: () => void
}

export function ErrorState({ message, onDismiss }: ErrorStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad"
    >
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 text-bad hover:brightness-125"
        >
          ✕
        </button>
      )}
    </motion.div>
  )
}
