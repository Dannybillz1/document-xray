/**
 * Generic shell route: server-side enforcement of the upload limit
 * (3/hour/IP). Files are processed client-side and never reach the server —
 * the client must obtain a ticket here before parsing an upload, which is
 * how the limit stays server-enforced. Unpaid: no daily-cap/credit spend.
 */
import { runCostGuards } from '@/lib/shell/guards'
import { RATE_LIMITS } from '@/lib/shell/rate-limit'

export const runtime = 'nodejs'

export async function POST(req: Request): Promise<Response> {
  const blocked = await runCostGuards(req, {
    limitPerHour: RATE_LIMITS.UPLOADS_PER_HOUR,
    bucket: 'upload',
    paid: false,
  })
  if (blocked) return blocked
  return Response.json({ success: true, data: { ok: true }, error: null })
}
