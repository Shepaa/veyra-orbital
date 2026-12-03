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

// Control characters and bidi overrides (used to visually spoof text, e.g. "gpj.exe") are never
// legitimate in a name. Joiners (ZWJ/ZWNJ) stay allowed — emoji and some scripts need them.
// oxlint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/
// As above, but newlines and tabs are allowed (multi-line notes).
const CONTROL_EXCEPT_NEWLINES =
  // oxlint-disable-next-line no-control-regex -- matching control characters is the point
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/
const noControl = (value: string) => !CONTROL.test(value)
const INVALID_CHARS = 'Please remove unsupported characters'

/** Single-line text: trimmed, bounded, no control characters. */
const line = (min: number, max: number, required: string) =>
  z.string().trim().min(min, required).max(max).refine(noControl, INVALID_CHARS)

export const guestStepSchema = z.object({
  firstName: line(1, 80, 'Enter your first name'),
  lastName: line(1, 80, 'Enter your last name'),
  email: z.email({ error: 'Enter a valid email address' }).trim().toLowerCase().max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, 'Enter a phone number with country code'),
  country: line(2, 80, 'Enter your country of residence'),
  dateOfBirth: z.iso.date({ error: 'Enter your date of birth' }).refine((value) => {
    const age = ageOn(new Date(), new Date(value))
    return age >= MIN_AGE && age <= MAX_AGE
  }, `Guests must be between ${MIN_AGE} and ${MAX_AGE} years old`),
  notes: z
    .string()
    .trim()
    .max(1000)
    .refine((value) => !CONTROL_EXCEPT_NEWLINES.test(value), INVALID_CHARS)
    .optional(),
})

export const reservationSchema = missionStepSchema
  .extend(cabinStepSchema.shape)
  .extend(guestStepSchema.shape)
  .extend({
    /** Honeypot: hidden from people, irresistible to form-filling bots. Must stay empty. */
    fax: z.string().max(0).optional(),
  })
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
