/**
 * Generic shell module: the ordered cost gate every paid API route must pass.
 *
 * STRICT ORDER — never call a paid API before all four pass:
 *   1. TOOL_ENABLED env flag        → maintenance
 *   2. Per-IP rate limit            → hourly throttle
 *   3. Global daily counter         → env-configurable ceiling
 *   4. Credit-exhausted flag        → Supabase demo credit row
 */
import { errorResponse } from './errors'
import { checkRateLimit, getClientIp } from './rate-limit'
import { getCreditRemaining, tryConsumeDailyBudget } from './supabase'

export function isToolEnabled(): boolean {
  return process.env.TOOL_ENABLED !== 'false'
}

/**
 * Runs the four gates in order. Returns null when clear to proceed, or a
 * ready-to-return error Response when any gate blocks.
 */
export async function runCostGuards(
  req: Request,
  opts: { limitPerHour: number; bucket: string; paid?: boolean },
): Promise<Response | null> {
  const isPaid = opts.paid ?? true
  // Gate 1: kill switch
  if (!isToolEnabled()) return errorResponse('MAINTENANCE', 503)

  // Gate 2: per-IP rate limit
  const ip = getClientIp(req)
  if (!checkRateLimit(`${opts.bucket}:${ip}`, opts.limitPerHour)) {
    return errorResponse('RATE_LIMITED', 429)
  }

  // Gates 3 & 4 only guard paid (model-calling) routes.
  if (!isPaid) return null

  // Gate 3: global daily counter (atomic check-and-increment)
  if (!(await tryConsumeDailyBudget())) {
    return errorResponse('DAILY_CAP_REACHED', 429)
  }

  // Gate 4: demo credit flag
  const remaining = await getCreditRemaining()
  if (remaining !== null && remaining <= 0) {
    return errorResponse('CREDIT_EXHAUSTED', 402)
  }

  return null
}
