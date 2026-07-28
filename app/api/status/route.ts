/**
 * Generic shell route: cheap, unpaid status endpoint the client polls to
 * drive the credit meter, the guardrails panel, and pre-flight checks.
 * Fires zero paid API calls.
 *
 * The limits are reported from the same constants the guards enforce, so the
 * figures shown in the UI can never drift from the ones actually applied.
 */
import { isToolEnabled } from '@/lib/shell/guards'
import { RATE_LIMITS } from '@/lib/shell/rate-limit'
import {
  getCreditRemaining,
  getDailyRemaining,
  getDailyCap,
} from '@/lib/shell/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function limits() {
  return {
    asksPerHour: RATE_LIMITS.ASKS_PER_HOUR,
    uploadsPerHour: RATE_LIMITS.UPLOADS_PER_HOUR,
    dailyCap: getDailyCap(),
  }
}

export async function GET(): Promise<Response> {
  if (!isToolEnabled()) {
    return Response.json({
      success: true,
      data: {
        enabled: false,
        creditRemaining: 0,
        dailyRemaining: 0,
        dailyCap: 0,
        limits: limits(),
      },
      error: null,
    })
  }
  const [creditRemaining, dailyRemaining] = await Promise.all([
    getCreditRemaining(),
    getDailyRemaining(),
  ])
  return Response.json({
    success: true,
    data: {
      // Null = Supabase not wired yet; the client treats null as "available".
      enabled: true,
      creditRemaining,
      dailyRemaining,
      dailyCap: getDailyCap(),
      limits: limits(),
    },
    error: null,
  })
}
