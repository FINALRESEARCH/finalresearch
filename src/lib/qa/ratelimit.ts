import 'server-only'

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

/**
 * Submissions per IP. Generous, because the whole room shares the venue
 * wifi's IP: this stops a script, not an audience. Admin unlocks use the
 * portals' stricter limiter instead (lib/portal/ratelimit).
 *
 * Without Upstash (local dev) it falls back to an in-process counter.
 */
const LIMIT = 60
const WINDOW_SECONDS = 10 * 60

const url = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN

const limiter =
  url && token
    ? new Ratelimit({
        redis: new Redis({ url, token }),
        prefix: 'fr:qa:submit',
        limiter: Ratelimit.slidingWindow(LIMIT, `${WINDOW_SECONDS} s`),
        analytics: false,
      })
    : null

const memory = new Map<string, number[]>()

export async function consumeSubmission(ip: string): Promise<boolean> {
  if (limiter) {
    try {
      return (await limiter.limit(ip)).success
    } catch (error) {
      // Fail open: losing an audience's questions to a Redis hiccup is worse
      // than letting a few extra through. The honeypot still applies.
      console.error('[qa] rate limiter unavailable, allowing', error)
      return true
    }
  }

  const now = Date.now()
  const hits = (memory.get(ip) || []).filter((t) => now - t < WINDOW_SECONDS * 1000)
  if (hits.length >= LIMIT) return false
  hits.push(now)
  memory.set(ip, hits)
  return true
}
