import 'server-only'

import { createHash } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'

// Long enough to cover answering by email in the weeks after an event.
const SESSION_DAYS = 30
const PREFIX = 'qa:'

export const ADMIN_COOKIE = 'fr_qa_admin_v1'

function secret(): Uint8Array {
  const value = process.env.PORTAL_SESSION_SECRET
  if (!value) throw new Error('Missing environment variable: PORTAL_SESSION_SECRET')
  return new TextEncoder().encode(value)
}

/**
 * Same signing secret as client portals. The `qa:` subject prefix keeps the
 * two apart: a portal token's subject is a project code and never matches.
 */
export function issueAdminToken(sessionId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(`${PREFIX}${sessionId}`)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret())
}

/** The Q&A session this browser is signed in to, or null. */
export async function adminSessionId(): Promise<string | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    return payload.sub?.startsWith(PREFIX) ? payload.sub.slice(PREFIX.length) : null
  } catch {
    return null
  }
}

export const adminCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_DAYS * 24 * 60 * 60,
}

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

/** Salted so stored records never hold a raw address. */
export function hashIp(ip: string): string {
  return createHash('sha256')
    .update(`${process.env.PORTAL_SESSION_SECRET || ''}:qa:${ip}`)
    .digest('hex')
    .slice(0, 16)
}
