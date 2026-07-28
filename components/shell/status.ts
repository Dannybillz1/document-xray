'use client'
/**
 * Generic shell: client hook for the /api/status endpoint. Drives the credit
 * meter and lets the UI block paid actions before any network spend.
 */
import { useCallback, useEffect, useState } from 'react'

/** Server-enforced limits, reported so the UI can never misstate them. */
export type ToolLimits = {
  asksPerHour: number
  uploadsPerHour: number
  dailyCap: number
}

export type ToolStatus = {
  enabled: boolean
  /** Null = credit tracking not configured; treat as available. */
  creditRemaining: number | null
  dailyRemaining: number
  dailyCap: number
  limits: ToolLimits
}

const REFRESH_MS = 60_000

export function useToolStatus() {
  const [status, setStatus] = useState<ToolStatus | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/status')
      const json = await res.json()
      if (json?.success && json.data) setStatus(json.data as ToolStatus)
    } catch {
      // Status is advisory; server-side guards are authoritative.
    }
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(interval)
  }, [refresh])

  const isExhausted =
    status !== null &&
    (!status.enabled ||
      status.dailyRemaining <= 0 ||
      (status.creditRemaining !== null && status.creditRemaining <= 0))

  return { status, isExhausted, refresh }
}
