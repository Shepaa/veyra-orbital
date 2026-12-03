import { z } from 'zod'
import { reservationSchema } from '../shared/reservation.js'
import { createDb } from '../db/client.js'
import { createReservation } from '../server/reservations.js'
import { assertSameOrigin, clientIp, handle, HttpError, json, readJson } from '../server/http.js'
import { enforceRateLimits, LIMITS } from '../server/rateLimit.js'

const idempotencyKeySchema = z.uuid()

/**
 * POST /api/reservations
 * Header `Idempotency-Key: <uuid>` (required) — the client generates it once per booking attempt.
 * 201 on a new booking, 200 when the same key is replayed.
 */
export const POST = handle(async (request) => {
  assertSameOrigin(request)

  const key = idempotencyKeySchema.safeParse(request.headers.get('idempotency-key'))
  if (!key.success) {
    throw new HttpError(400, 'missing_idempotency_key', 'Idempotency-Key header must be a UUID')
  }

  const { db, pool } = createDb()
  try {
    // Count the attempt before doing any work on the body, so junk floods are limited too.
    await enforceRateLimits(db, clientIp(request), [LIMITS.reserveBurst, LIMITS.reserveDaily])

    const body = await readJson(request)
    if (isBot(body)) {
      console.warn('reservation rejected: honeypot filled')
      throw new HttpError(422, 'validation_failed', 'Some details need your attention.')
    }

    const parsed = reservationSchema.safeParse(body)
    if (!parsed.success) {
      throw new HttpError(
        422,
        'validation_failed',
        'Some details need your attention.',
        z.flattenError(parsed.error).fieldErrors,
      )
    }

    const { reservation, created } = await createReservation(db, parsed.data, key.data)
    return json({ reservation }, created ? 201 : 200)
  } finally {
    await pool.end()
  }
})

/** The hidden `fax` field is only ever filled by bots. Rejected without saying why. */
function isBot(body: unknown) {
  return typeof body === 'object' && body !== null && 'fax' in body && Boolean(body.fax)
}
