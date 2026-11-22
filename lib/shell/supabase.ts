/**
 * Generic shell module: Supabase access for the demo-credit row and the
 * global daily counter. Server-side only — never import from a client
 * component. Degrades gracefully when env vars are absent (local dev before
 * keys are wired): credit reads report "available", the daily counter falls
 * back to an in-memory count so the ceiling still holds per instance.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const DEFAULT_DAILY_CAP = 30

/** Wait before retrying a request Supabase rejected for clock skew. */
const CLOCK_SKEW_RETRY_MS = 1000

type SupabaseResult = { error: { message?: string } | null }

/**
 * Supabase occasionally rejects a request with "JWT issued at future" when its
 * gateway and database clocks drift by a moment. The request never ran, so one
 * retry after a short pause is safe, including for the counting RPCs.
 */
async function withClockSkewRetry<T extends SupabaseResult>(
  run: () => PromiseLike<T>,
): Promise<T> {
  const first = await run()
  if (!/issued at future/i.test(first.error?.message ?? '')) return first
  await new Promise((resolve) => setTimeout(resolve, CLOCK_SKEW_RETRY_MS))
  return run()
}

/** Reads an env var, treating empty/whitespace values as unset. */
function envVar(name: string): string | null {
  const value = process.env[name]?.trim()
  return value ? value : null
}

export function hasServiceRoleKey(): boolean {
  return envVar('SUPABASE_SERVICE_ROLE_KEY') !== null
}

function getServerClient(): SupabaseClient | null {
  const url = envVar('NEXT_PUBLIC_SUPABASE_URL')
  const key =
    envVar('SUPABASE_SERVICE_ROLE_KEY') ??
    envVar('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false } })
}

export function getDailyCap(): number {
  const parsed = Number.parseInt(process.env.DAILY_CAP ?? '', 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_CAP
}

/** Reads the demo credit row. Null remaining = Supabase not configured. */
export async function getCreditRemaining(): Promise<number | null> {
  const client = getServerClient()
  if (!client) return null
  const { data, error } = await withClockSkewRetry(() =>
    client.from('docxray_demo_credit').select('remaining').eq('id', 1).maybeSingle(),
  )
  if (error) {
    console.error('[supabase] credit read failed:', error.message)
    // Fail closed on read errors: treat as exhausted rather than spend money blind.
    return 0
  }
  return data?.remaining ?? null
}

/**
 * Atomically decrements the demo credit by one via the security-definer RPC
 * `docxray_consume_credit` (never below zero — enforced in Postgres). Called
 * only after a paid answer completes successfully; failed or blocked requests
 * never consume credit. Requires the service role key. Returns the new
 * remaining value, or null when Supabase is not configured / the call failed
 * (the meter then just refreshes from the next status poll).
 */
export async function consumeCredit(): Promise<number | null> {
  const client = getServerClient()
  if (!client || !hasServiceRoleKey()) return null
  const { data, error } = await withClockSkewRetry(() =>
    client.rpc('docxray_consume_credit'),
  )
  if (error) {
    console.error('[supabase] credit consume RPC failed:', error.message)
    return null
  }
  if (data === null || data === undefined) return null
  const value = Number(data)
  return Number.isFinite(value) ? value : null
}

// In-memory fallback daily counter (per instance) when Supabase is absent.
const globalStore = globalThis as unknown as {
  __dailyCounter?: { day: string; count: number }
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Atomically increments today's usage counter and returns true if the request
 * is within the ceiling. Uses a security-definer RPC when Supabase is
 * configured; otherwise an in-memory fallback.
 */
export async function tryConsumeDailyBudget(): Promise<boolean> {
  const ceiling = getDailyCap()
  const client = getServerClient()
  if (client && hasServiceRoleKey()) {
    const { data, error } = await withClockSkewRetry(() =>
      client.rpc('docxray_increment_daily_usage', { ceiling }),
    )
    if (error) {
      console.error('[supabase] daily counter RPC failed:', error.message)
      return false // fail closed
    }
    return data === true
  }
  const existing = globalStore.__dailyCounter
  const day = todayKey()
  const count = existing?.day === day ? existing.count : 0
  if (count >= ceiling) return false
  globalStore.__dailyCounter = { day, count: count + 1 }
  return true
}

/** Read-only view of today's remaining budget for the status endpoint. */
export async function getDailyRemaining(): Promise<number> {
  const ceiling = getDailyCap()
  const client = getServerClient()
  if (client && hasServiceRoleKey()) {
    const { data, error } = await withClockSkewRetry(() =>
      client.from('docxray_usage_counters').select('count').eq('day', todayKey()).maybeSingle(),
    )
    if (error) {
      console.error('[supabase] daily counter read failed:', error.message)
      return 0
    }
    return Math.max(0, ceiling - (data?.count ?? 0))
  }
  const existing = globalStore.__dailyCounter
  const used = existing?.day === todayKey() ? existing.count : 0
  return Math.max(0, ceiling - used)
}
