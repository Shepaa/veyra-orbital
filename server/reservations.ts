import { randomInt } from 'node:crypto'
import { and, count, eq, sql } from 'drizzle-orm'
import { CABINS } from '../shared/catalog.js'
import type { Reservation, ReservationCreated } from '../shared/reservation.js'
import type { Db } from '../db/client.js'
import { missions, reservations } from '../db/schema.js'
import { HttpError } from './http.js'

// No 0/O, 1/I/L — references get read out over the phone.
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function generateReference() {
  let code = ''
  for (let i = 0; i < 6; i++) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]
  return `VEY-${code}`
}

const UNIQUE_VIOLATION = '23505'

/** Anti-hoarding: one person can't hold seats on more than this many departures. */
const MAX_RESERVATIONS_PER_EMAIL = 3

function uniqueViolationOn(error: unknown, constraint: string) {
  const cause = (error as { cause?: { code?: string; constraint?: string } }).cause ?? error
  const pg = cause as { code?: string; constraint?: string }
  return pg.code === UNIQUE_VIOLATION && pg.constraint === constraint
}

async function findByIdempotencyKey(db: Db, key: string): Promise<ReservationCreated | null> {
  const [row] = await db
    .select({
      reference: reservations.reference,
      missionCode: missions.code,
      launchAt: missions.launchAt,
    })
    .from(reservations)
    .innerJoin(missions, eq(missions.id, reservations.missionId))
    .where(eq(reservations.idempotencyKey, key))
  return row ? { ...row, launchAt: row.launchAt.toISOString() } : null
}

/**
 * Books a cabin on a mission.
 *
 * Seat and cabin limits are checked inside a transaction that first takes a per-mission
 * advisory lock, so two guests racing for the last seat are serialised: the second one sees the
 * first booking and gets a 409 instead of overselling the flight. (An advisory lock rather than
 * `SELECT … FOR UPDATE`, which would require UPDATE rights on `missions` — the app's database
 * role deliberately can't modify missions.)
 *
 * The idempotency key makes retries safe: re-sending the same request returns the original
 * booking (`created: false`) instead of creating a duplicate.
 */
export async function createReservation(
  db: Db,
  input: Reservation,
  idempotencyKey: string,
): Promise<{ reservation: ReservationCreated; created: boolean }> {
  const existing = await findByIdempotencyKey(db, idempotencyKey)
  if (existing) return { reservation: existing, created: false }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const reservation = await db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${input.missionId}::text, 0))`,
        )
        const [mission] = await tx.select().from(missions).where(eq(missions.id, input.missionId))

        if (!mission) {
          throw new HttpError(404, 'mission_not_found', 'That departure no longer exists.')
        }
        if (mission.launchAt <= new Date()) {
          throw new HttpError(
            409,
            'mission_departed',
            'That departure is no longer open for booking.',
          )
        }

        const [mine] = await tx
          .select({
            total: count(),
            onThisMission: sql<number>`count(*) filter (where ${reservations.missionId} = ${mission.id})::int`,
          })
          .from(reservations)
          .where(eq(reservations.email, input.email))
        if (mine.onThisMission > 0) {
          throw new HttpError(
            409,
            'already_reserved',
            'You already hold a reservation on this departure. Your concierge can change it for you.',
          )
        }
        if (mine.total >= MAX_RESERVATIONS_PER_EMAIL) {
          throw new HttpError(
            409,
            'reservation_limit',
            `Guests can hold up to ${MAX_RESERVATIONS_PER_EMAIL} reservations at a time. Your concierge can help with more.`,
          )
        }

        const [{ seatsTaken }] = await tx
          .select({ seatsTaken: sql<number>`coalesce(sum(${reservations.guests}), 0)::int` })
          .from(reservations)
          .where(eq(reservations.missionId, mission.id))

        const seatsLeft = mission.seatsTotal - seatsTaken
        if (input.guests > seatsLeft) {
          throw new HttpError(
            409,
            'not_enough_seats',
            seatsLeft === 0
              ? 'This departure has just sold out. Please choose another date.'
              : `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left on this departure.`,
          )
        }

        const limit = CABINS[input.cabin].perMission
        if (limit !== undefined) {
          const [{ taken }] = await tx
            .select({ taken: sql<number>`count(*)::int` })
            .from(reservations)
            .where(and(eq(reservations.missionId, mission.id), eq(reservations.cabin, input.cabin)))
          if (taken >= limit) {
            throw new HttpError(
              409,
              'cabin_unavailable',
              `The ${CABINS[input.cabin].name} is already reserved on this departure.`,
            )
          }
        }

        const [row] = await tx
          .insert(reservations)
          .values({
            reference: generateReference(),
            missionId: mission.id,
            cabin: input.cabin,
            guests: input.guests,
            firstName: input.firstName,
            lastName: input.lastName,
            email: input.email,
            phone: input.phone,
            country: input.country,
            dateOfBirth: input.dateOfBirth,
            notes: input.notes || null,
            idempotencyKey,
          })
          .returning({ reference: reservations.reference })

        return {
          reference: row.reference,
          missionCode: mission.code,
          launchAt: mission.launchAt.toISOString(),
        }
      })
      return { reservation, created: true }
    } catch (error) {
      // A concurrent retry with the same key won the race — return its booking.
      if (uniqueViolationOn(error, 'reservations_idempotencyKey_unique')) {
        const winner = await findByIdempotencyKey(db, idempotencyKey)
        if (winner) return { reservation: winner, created: false }
      }
      // Same person, same departure, submitted twice at once — the unique index caught it.
      if (uniqueViolationOn(error, 'reservations_mission_email_unique')) {
        throw new HttpError(
          409,
          'already_reserved',
          'You already hold a reservation on this departure. Your concierge can change it for you.',
        )
      }
      // Reference collision (1 in ~887M) — try again with a new one.
      if (uniqueViolationOn(error, 'reservations_reference_unique')) continue
      throw error
    }
  }
  throw new Error('Could not generate a unique reservation reference')
}
