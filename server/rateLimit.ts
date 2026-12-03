import { createHash } from 'node:crypto'
import { lt, sql } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { rateLimits } from '../db/schema.js'
import { HttpError } from './http.js'

export type Limit = { name: string; limit: number; windowSeconds: number }

export const LIMITS = {
  /** Browsing availability: generous, only stops scrapers and floods. */
  missions: { name: 'missions:1m', limit: 60, windowSeconds: 60 },
  /** Booking: a real guest makes one or two attempts; a bot makes hundreds. */
  reserveBurst: { name: 'reserve:10m', limit: 5, windowSeconds: 600 },
  reserveDaily: { name: 'reserve:1d', limit: 20, windowSeconds: 86_400 },
} satisfies Record<string, Limit>

const STALE_AFTER_MS = 2 * 86_400_000
const CLEANUP_PROBABILITY = 0.02

/** Salted so the stored hash can't be reversed by hashing all 4 billion IPv4 addresses. */
let warnedAboutSalt = false

function hashIp(ip: string) {
  const salt = process.env.RATE_LIMIT_SALT ?? 'dev-only-salt'
  if (!process.env.RATE_LIMIT_SALT && process.env.VERCEL_ENV === 'production' && !warnedAboutSalt) {
    warnedAboutSalt = true
    console.warn('RATE_LIMIT_SALT is not set — IP hashes are guessable. Set it in Vercel env.')
  }
  return createHash('sha256').update(`${salt}:${ip}`).digest('base64url').slice(0, 22)
}

/**
 * Fixed-window rate limiting backed by Postgres: one atomic upsert per limit, so concurrent
 * requests across serverless instances can't race past the cap. Throws 429 with Retry-After.
 *
 * This is the application layer. Volumetric floods are absorbed earlier by Vercel's edge
 * (automatic DDoS mitigation) — this stops abusive clients that get through, e.g. booking bots.
 */
export async function enforceRateLimits(db: Db, ip: string, limits: Limit[]) {
  const id = hashIp(ip)
  const now = Date.now()

  for (const { name, limit, windowSeconds } of limits) {
    const windowMs = windowSeconds * 1000
    const windowStart = new Date(Math.floor(now / windowMs) * windowMs)
    const [row] = await db
      .insert(rateLimits)
      .values({ key: `${name}:${id}`, windowStart, count: 1 })
      .onConflictDoUpdate({
        target: [rateLimits.key, rateLimits.windowStart],
        set: { count: sql`${rateLimits.count} + 1` },
      })
      .returning({ count: rateLimits.count })

    if (row.count > limit) {
      const retryAfter = Math.ceil((windowStart.getTime() + windowMs - now) / 1000)
      console.warn(`rate limit hit: ${name} (${row.count}/${limit})`)
      throw new HttpError(
        429,
        'rate_limited',
        'Too many requests. Please wait a few minutes and try again.',
        undefined,
        { 'Retry-After': String(retryAfter) },
      )
    }
  }

  // Opportunistic cleanup instead of a cron job.
  if (Math.random() < CLEANUP_PROBABILITY) {
    await db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(now - STALE_AFTER_MS)))
  }
}
