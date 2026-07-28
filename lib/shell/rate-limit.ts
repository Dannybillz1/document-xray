/**
 * Generic shell module: in-memory per-IP sliding-window rate limiter.
 * Suitable for a single-instance demo (Vercel Fluid Compute reuses instances;
 * a cold start resets windows, which only ever errs permissive).
 */

const HOUR_MS = 60 * 60 * 1000

type Bucket = { timestamps: number[] }

const globalStore = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, Bucket>
}

function getBuckets(): Map<string, Bucket> {
  if (!globalStore.__rateLimitBuckets) {
    globalStore.__rateLimitBuckets = new Map()
  }
  return globalStore.__rateLimitBuckets
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') ?? 'local'
}

/**
 * Returns true if the request is allowed and records it; false if over limit.
 * Pure sliding window: only timestamps within the last hour count.
 */
export function checkRateLimit(key: string, maxPerHour: number): boolean {
  const buckets = getBuckets()
  const now = Date.now()
  const existing = buckets.get(key) ?? { timestamps: [] }
  const recent = existing.timestamps.filter((t) => now - t < HOUR_MS)
  if (recent.length >= maxPerHour) {
    buckets.set(key, { timestamps: recent })
    return false
  }
  buckets.set(key, { timestamps: [...recent, now] })
  return true
}

/**
 * Public-demo defaults. Override per environment so local development isn't
 * throttled by limits meant to protect a deployed demo — set generous values
 * in .env.local and leave production on the defaults.
 */
const DEFAULT_ASKS_PER_HOUR = 10
const DEFAULT_UPLOADS_PER_HOUR = 3

function limitFromEnv(name: string, fallback: number): number {
  const parsed = Number.parseInt(process.env[name] ?? '', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const RATE_LIMITS = {
  get ASKS_PER_HOUR(): number {
    return limitFromEnv('RATE_LIMIT_ASKS_PER_HOUR', DEFAULT_ASKS_PER_HOUR)
  },
  get UPLOADS_PER_HOUR(): number {
    return limitFromEnv('RATE_LIMIT_UPLOADS_PER_HOUR', DEFAULT_UPLOADS_PER_HOUR)
  },
}
