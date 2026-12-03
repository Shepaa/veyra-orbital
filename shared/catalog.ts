/**
 * Product catalog shared by the landing page, the reserve flow and the API.
 * Tiers and cabins are static content; mission departures and seat availability live in the DB.
 */

/** First crewed departure (mission VO-001). Drives the hero countdown and the seed manifest. */
export const FIRST_LAUNCH_AT = '2031-03-14T06:20:00Z'

export const TIER_IDS = ['meridian', 'zenith', 'apogee'] as const
export type TierId = (typeof TIER_IDS)[number]

export type Tier = {
  id: TierId
  name: string
  tagline: string
  priceUsd: number
  /** Guests aboard per departure — smaller is more exclusive. */
  seats: number
  highlights: string[]
}

export const TIERS: Record<TierId, Tier> = {
  meridian: {
    id: 'meridian',
    name: 'Meridian',
    tagline: 'Seven nights in orbit',
    priceUsd: 1_850_000,
    seats: 8,
    highlights: [
      'Seven nights aboard Veyra Station',
      'Twelve weeks of private flight preparation',
      'Cupola access and guided Earth observation',
      'Chef-designed orbital menu',
    ],
  },
  zenith: {
    id: 'zenith',
    name: 'Zenith',
    tagline: 'Orbit, with a step outside',
    priceUsd: 2_900_000,
    seats: 6,
    highlights: [
      'Everything in Meridian',
      'Tethered spacewalk with a flight engineer',
      'Personal 8K orbital film of your stay',
      'Priority cabin selection',
    ],
  },
  apogee: {
    id: 'apogee',
    name: 'Apogee',
    tagline: 'The station, yours alone',
    priceUsd: 6_400_000,
    seats: 4,
    highlights: [
      'Everything in Zenith',
      'Private charter — the station for up to four guests',
      'Observatory Suite included',
      'Dedicated mission crew and concierge',
    ],
  },
}

export const CABIN_IDS = ['pod', 'cupola', 'observatory'] as const
export type CabinId = (typeof CABIN_IDS)[number]

export type Cabin = {
  id: CabinId
  name: string
  description: string
  maxGuests: number
  /** Added to the tier price, per cabin. */
  supplementUsd: number
  /** How many of this cabin exist on the station; unlimited when omitted. */
  perMission?: number
}

export const CABINS: Record<CabinId, Cabin> = {
  pod: {
    id: 'pod',
    name: 'Orbital Pod',
    description: 'A private sleeping pod with a porthole facing Earth. Quiet, compact, considered.',
    maxGuests: 1,
    supplementUsd: 0,
  },
  cupola: {
    id: 'cupola',
    name: 'Cupola Suite',
    description: 'A suite for two built around a domed window. Sunrise every 92 minutes.',
    maxGuests: 2,
    supplementUsd: 450_000,
  },
  observatory: {
    id: 'observatory',
    name: 'Observatory Suite',
    description: 'Floor-to-ceiling glass on the Earth-facing side. One per station.',
    maxGuests: 2,
    supplementUsd: 1_200_000,
    perMission: 1,
  },
}

export type Quote = {
  perGuestUsd: number
  guests: number
  cabinSupplementUsd: number
  totalUsd: number
}

/** Price of a booking: tier price per guest plus a per-cabin supplement (Apogee includes the Observatory). */
export function quote(tierId: TierId, cabinId: CabinId, guests: number): Quote {
  const perGuestUsd = TIERS[tierId].priceUsd
  const cabinSupplementUsd =
    tierId === 'apogee' && cabinId === 'observatory' ? 0 : CABINS[cabinId].supplementUsd
  return {
    perGuestUsd,
    guests,
    cabinSupplementUsd,
    totalUsd: perGuestUsd * guests + cabinSupplementUsd,
  }
}
