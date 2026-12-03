import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgEnum,
  primaryKey,
  uniqueIndex,
  pgTable,
  text,
  timestamp,
  uuid,
  date,
} from 'drizzle-orm/pg-core'
import { CABIN_IDS, TIER_IDS } from '../shared/catalog.js'

export const tierEnum = pgEnum('tier', TIER_IDS)
export const cabinEnum = pgEnum('cabin', CABIN_IDS)

export const missions = pgTable(
  'missions',
  {
    id: uuid().primaryKey().defaultRandom(),
    code: text().notNull().unique(),
    tier: tierEnum().notNull(),
    launchAt: timestamp({ withTimezone: true }).notNull(),
    returnAt: timestamp({ withTimezone: true }).notNull(),
    seatsTotal: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('missions_seats_positive', sql`${t.seatsTotal} > 0`),
    check('missions_return_after_launch', sql`${t.returnAt} > ${t.launchAt}`),
    index('missions_launch_at_idx').on(t.launchAt),
  ],
)

export const reservations = pgTable(
  'reservations',
  {
    id: uuid().primaryKey().defaultRandom(),
    reference: text().notNull().unique(),
    missionId: uuid()
      .notNull()
      .references(() => missions.id, { onDelete: 'restrict' }),
    cabin: cabinEnum().notNull(),
    guests: integer().notNull(),
    firstName: text().notNull(),
    lastName: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    country: text().notNull(),
    dateOfBirth: date().notNull(),
    notes: text(),
    /** Client-generated key so a retried submit never creates a second booking. */
    idempotencyKey: uuid().notNull().unique(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('reservations_guests_range', sql`${t.guests} between 1 and 2`),
    index('reservations_mission_id_idx').on(t.missionId),
    // One reservation per person per departure (emails are lower-cased by the schema).
    uniqueIndex('reservations_mission_email_unique').on(t.missionId, t.email),
    index('reservations_email_idx').on(t.email),
  ],
)

/**
 * Fixed-window request counters for rate limiting. `key` is "<limit name>:<salted IP hash>" —
 * raw IP addresses are never stored.
 */
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: text().notNull(),
    windowStart: timestamp({ withTimezone: true }).notNull(),
    count: integer().notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.key, t.windowStart] }),
    index('rate_limits_window_start_idx').on(t.windowStart),
  ],
)
