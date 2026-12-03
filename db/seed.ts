import { sql } from 'drizzle-orm'
import { FIRST_LAUNCH_AT, TIERS, type TierId } from '../shared/catalog.js'
import { createDb } from './client.js'
import { missions } from './schema.js'

process.loadEnvFile?.('.env')

const STAY_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

// The 2031 manifest: first flight in March, then a departure roughly every month.
const manifest: Array<[launch: string, tier: TierId]> = [
  [FIRST_LAUNCH_AT, 'meridian'],
  ['2031-04-11T05:45:00Z', 'zenith'],
  ['2031-05-09T07:10:00Z', 'meridian'],
  ['2031-06-20T04:55:00Z', 'apogee'],
  ['2031-07-18T06:00:00Z', 'zenith'],
  ['2031-08-15T05:30:00Z', 'meridian'],
  ['2031-09-19T06:40:00Z', 'zenith'],
  ['2031-10-17T07:05:00Z', 'meridian'],
  ['2031-11-14T06:15:00Z', 'apogee'],
  ['2031-12-12T05:50:00Z', 'zenith'],
]

async function main() {
  // Seeding writes the schedule, so it runs as the database owner, not the app role.
  const { db, pool } = createDb(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL)
  try {
    const rows = manifest.map(([launch, tier], i) => {
      const launchAt = new Date(launch)
      return {
        code: `VO-${String(i + 1).padStart(3, '0')}`,
        tier,
        launchAt,
        returnAt: new Date(launchAt.getTime() + STAY_DAYS * DAY_MS),
        seatsTotal: TIERS[tier].seats,
      }
    })

    // Idempotent: re-running the seed updates the schedule, never duplicates it.
    await db
      .insert(missions)
      .values(rows)
      .onConflictDoUpdate({
        target: missions.code,
        set: {
          tier: sql`excluded.tier`,
          launchAt: sql`excluded.launch_at`,
          returnAt: sql`excluded.return_at`,
          seatsTotal: sql`excluded.seats_total`,
        },
      })

    console.log(`Seeded ${rows.length} missions`)
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
