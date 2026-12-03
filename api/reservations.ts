import { z } from 'zod'
import { reservationSchema } from '../shared/reservation.js'
import { createDb } from '../db/client.js'
import { createReservation } from '../server/reservations.js'
import { handle, HttpError, json, readJson } from '../server/http.js'

const idempotencyKeySchema = z.uuid()

/**
 * POST /api/reservations
 * Header `Idempotency-Key: <uuid>` (required) — the client generates it once per booking attempt.
 * 201 on a new booking, 200 when the same key is replayed.
 */
export const POST = handle(async (request) => {
  const key = idempotencyKeySchema.safeParse(request.headers.get('idempotency-key'))
  if (!key.success) {
    throw new HttpError(400, 'missing_idempotency_key', 'Idempotency-Key header must be a UUID')
  }

  const parsed = reservationSchema.safeParse(await readJson(request))
  if (!parsed.success) {
    throw new HttpError(
      422,
      'validation_failed',
      'Some details need your attention.',
      z.flattenError(parsed.error).fieldErrors,
    )
  }

  const { db, pool } = createDb()
  try {
    const { reservation, created } = await createReservation(db, parsed.data, key.data)
    return json({ reservation }, created ? 201 : 200)
  } finally {
    await pool.end()
  }
})
