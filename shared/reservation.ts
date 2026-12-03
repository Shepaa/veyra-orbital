import { z } from 'zod'
import { CABIN_IDS, CABINS, TIER_IDS, type CabinId } from './catalog.js'

/**
 * Validation for the reserve flow. The same schemas run in the browser (per step)
 * and in the API (whole payload), so the rules can never drift apart.
 */

const MIN_AGE = 18
const MAX_AGE = 75

// UTC getters on both sides: an ISO date string parses as UTC midnight, so local getters
// would shift birthdays by a day west of Greenwich.
function ageOn(date: Date, birth: Date) {
  let age = date.getUTCFullYear() - birth.getUTCFullYear()
  const m = date.getUTCMonth() - birth.getUTCMonth()
  if (m < 0 || (m === 0 && date.getUTCDate() < birth.getUTCDate())) age--
  return age
}

export const missionStepSchema = z.object({
  missionId: z.uuid({ error: 'Choose a departure' }),
})

export const cabinStepSchema = z.object({
  cabin: z.enum(CABIN_IDS, { error: 'Choose a cabin' }),
  guests: z.coerce.number().int().min(1).max(2),
})

export const guestStepSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(80),
  lastName: z.string().trim().min(1, 'Enter your last name').max(80),
  email: z.email({ error: 'Enter a valid email address' }).trim().toLowerCase().max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, 'Enter a phone number with country code'),
  country: z.string().trim().min(2, 'Enter your country of residence').max(80),
  dateOfBirth: z.iso.date({ error: 'Enter your date of birth' }).refine((value) => {
    const age = ageOn(new Date(), new Date(value))
    return age >= MIN_AGE && age <= MAX_AGE
  }, `Guests must be between ${MIN_AGE} and ${MAX_AGE} years old`),
  notes: z.string().trim().max(1000).optional(),
})

export const reservationSchema = missionStepSchema
  .extend(cabinStepSchema.shape)
  .extend(guestStepSchema.shape)
  .refine((data) => data.guests <= CABINS[data.cabin].maxGuests, {
    path: ['guests'],
    error: 'This cabin does not fit that many guests',
  })

export type ReservationInput = z.input<typeof reservationSchema>
export type Reservation = z.output<typeof reservationSchema>

/** Public shape of a departure, as returned by GET /api/missions. */
export type Mission = {
  id: string
  code: string
  tier: (typeof TIER_IDS)[number]
  launchAt: string
  returnAt: string
  seatsTotal: number
  seatsLeft: number
  /** Cabins with a per-mission limit that are already taken. */
  soldOutCabins: CabinId[]
}

export type ReservationCreated = {
  reference: string
  missionCode: string
  launchAt: string
}

export type ApiError = {
  error: { code: string; message: string; fields?: Record<string, string[]> }
}
