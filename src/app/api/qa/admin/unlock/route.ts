import { NextResponse, type NextRequest } from 'next/server'

import { findSessionByPasscode } from '@/lib/qa/data'
import { ADMIN_COOKIE, adminCookieOptions, clientIp, issueAdminToken } from '@/lib/qa/auth'
import { assertRateLimiterReady, consumeUnlockAttempt } from '@/lib/portal/ratelimit'

const DENIED = { ok: false as const, error: 'Incorrect passcode' }

/** The passcode picks the session: each event has its own. */
export async function POST(request: NextRequest) {
  try {
    assertRateLimiterReady()
  } catch (error) {
    console.error('[qa]', error)
    return NextResponse.json({ ok: false, error: 'Temporarily unavailable' }, { status: 503 })
  }

  // Same budget as portal unlocks (5 per 10 minutes, 25 a day), spent before
  // the passcode is checked so guessing always costs.
  const limit = await consumeUnlockAttempt('qa-admin', clientIp(request))
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    )
  }

  let passcode = ''
  try {
    const body = await request.json()
    passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : ''
  } catch {
    return NextResponse.json(DENIED, { status: 401 })
  }
  if (!passcode) return NextResponse.json(DENIED, { status: 401 })

  const sessionId = await findSessionByPasscode(passcode)
  if (!sessionId) return NextResponse.json(DENIED, { status: 401 })

  const response = NextResponse.json({ ok: true })
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: await issueAdminToken(sessionId),
    ...adminCookieOptions,
  })
  return response
}
