/**
 * Generic shell route: cheap, unpaid status endpoint the client polls to
 * drive the credit meter and pre-flight checks. Fires zero paid API calls.
 */
import { isToolEnabled } from '@/lib/shell/guards'
import {
  getCreditRemaining,
  getDailyRemaining,
  getDailyCap,
} from '@/lib/shell/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  if (!isToolEnabled()) {
    return Response.json({
      success: true,
      data: { enabled: false, creditRemaining: 0, dailyRemaining: 0, dailyCap: 0 },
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
      enabled: true,
      // Null = Supabase not wired yet; the client treats null as "available".
      creditRemaining,
      dailyRemaining,
      dailyCap: getDailyCap(),
    },
    error: null,
  })
}
