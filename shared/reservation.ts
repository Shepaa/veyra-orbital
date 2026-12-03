import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js'
import { z } from 'zod'
import { CABIN_IDS, CABINS, TIER_IDS, type CabinId } from './catalog.js'
import { isCountryCode } from './countries.js'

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

/** Field length caps, shared with the inputs' maxLength so typing can't overshoot them. */
export const LIMITS = { name: 80, email: 254, phone: 24, notes: 1000 } as const

// Letters from any script (with their combining marks), joined by single spaces, hyphens,
// apostrophes or dots: "Anne-Marie", "O’Brien", "J. R.", "Nguyễn", "Шепелев", "李".
const NAME = /^\p{L}\p{M}*(?:[\p{L}\p{M}]|[ '’.-](?=[\p{L}\p{M} ]))*\.?$/u

/** A person's name: trimmed, inner whitespace collapsed, letters and name punctuation only. */
const name = (required: string) =>
  z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, ' '))
    .pipe(
      z
        .string()
        .min(1, { error: required, abort: true })
        .max(LIMITS.name)
        .refine(noControl, { error: INVALID_CHARS, abort: true })
        .regex(NAME, 'Use letters, spaces, hyphens and apostrophes only'),
    )

export const guestStepSchema = z.object({
  firstName: name('Enter your first name'),
  lastName: name('Enter your last name'),
  // Trim before checking the format: autofill and paste often bring a trailing space.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(
      z
        .string()
        .min(1, { error: 'Enter your email address', abort: true })
        .max(LIMITS.email)
        .pipe(z.email({ error: 'Enter a valid email address' })),
    ),
  // Checked against each country's numbering plan; stored in E.164 (+442079460958).
  phone: z
    .string()
    .trim()
    .min(1, { error: 'Enter your phone number', abort: true })
    .max(LIMITS.phone, { abort: true })
    .refine((value) => value.startsWith('+'), {
      error: 'Start with + and your country code',
      abort: true,
    })
    .refine((value) => isValidPhoneNumber(value), 'This phone number doesn’t look right')
    .transform((value) => parsePhoneNumber(value).number),
  country: z.string().refine(isCountryCode, 'Choose your country of residence'),
  dateOfBirth: z.iso.date({ error: 'Enter your date of birth', abort: true }).refine((value) => {
    const age = ageOn(new Date(), new Date(value))
    return age >= MIN_AGE && age <= MAX_AGE
  }, `Guests must be between ${MIN_AGE} and ${MAX_AGE} years old`),
  notes: z
    .string()
    .trim()
    .max(LIMITS.notes, `Keep it under ${LIMITS.notes} characters`)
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
