/**
 * Generic shell proxy (Next 16's middleware convention): first line of
 * defense for every API route. Applies the kill switch before any route
 * handler runs. The remaining gates (per-IP rate limit, daily cap, credit)
 * run in lib/shell/guards.ts inside each route — same process, strictly
 * before any paid call.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { ERROR_MESSAGES } from '@/lib/shell/errors'

export function proxy(req: NextRequest) {
  // /api/status stays reachable so the UI can display the maintenance state.
  if (req.nextUrl.pathname === '/api/status') return NextResponse.next()
  if (process.env.TOOL_ENABLED === 'false') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.MAINTENANCE, code: 'MAINTENANCE' },
      { status: 503 },
    )
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
