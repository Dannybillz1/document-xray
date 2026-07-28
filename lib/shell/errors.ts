/**
 * Generic shell module: every user-facing failure has a specific, human message.
 * Tool-specific codes live alongside generic ones so the map stays the single
 * source of truth for copy.
 */

export type AppErrorCode =
  | 'MAINTENANCE'
  | 'RATE_LIMITED'
  | 'DAILY_CAP_REACHED'
  | 'CREDIT_EXHAUSTED'
  | 'UPSTREAM_FAILED'
  | 'BAD_REQUEST'
  // Document X-Ray specific
  | 'FILE_TOO_LARGE'
  | 'TOO_MANY_PAGES'
  | 'NOT_A_PDF'
  | 'PASSWORD_PROTECTED'
  | 'UNPARSEABLE_PDF'
  | 'SCANNED_PDF'
  | 'EMPTY_FILE'
  | 'SESSION_EXPIRED'

export const ERROR_MESSAGES: Record<AppErrorCode, string> = {
  MAINTENANCE:
    'Document X-Ray is temporarily down for maintenance. Please check back soon.',
  RATE_LIMITED:
    "You've hit the demo's hourly limit. Give it a little while and try again.",
  DAILY_CAP_REACHED:
    "The demo's daily budget is used up for today. It resets at midnight UTC — come back tomorrow.",
  CREDIT_EXHAUSTED:
    'The demo credit for this tool is exhausted. No more questions can be answered until it is topped up.',
  UPSTREAM_FAILED:
    'The AI service had a hiccup answering that. Your document is fine — please try asking again.',
  BAD_REQUEST: "That request didn't look right. Refresh the page and try again.",
  FILE_TOO_LARGE: 'This file is over the 10 MB limit. Try a smaller PDF.',
  TOO_MANY_PAGES:
    'This document has more than 50 pages. The demo is limited to 50 — try a shorter PDF.',
  NOT_A_PDF: "That file isn't a PDF. Only .pdf files with a text layer are supported.",
  PASSWORD_PROTECTED:
    'This PDF is password-protected. Remove the password and upload it again.',
  UNPARSEABLE_PDF:
    "This PDF couldn't be read — it may be corrupted. Try re-exporting or a different file.",
  SCANNED_PDF: "This looks like a scanned document. OCR isn't supported yet.",
  EMPTY_FILE: 'That file is empty. Pick a PDF with actual content.',
  SESSION_EXPIRED:
    'Your session expired after an hour, and the document was purged from memory. Upload it again to continue.',
}

export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    public readonly status: number = 400,
  ) {
    super(ERROR_MESSAGES[code])
    this.name = 'AppError'
  }
}

export function errorResponse(code: AppErrorCode, status: number): Response {
  return Response.json(
    { success: false, error: ERROR_MESSAGES[code], code },
    { status },
  )
}
