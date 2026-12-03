import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm'
import { CABINS, CABIN_IDS, type TierId } from '../shared/catalog.js'
import type { Mission } from '../shared/reservation.js'
import type { Db } from '../db/client.js'
import { missions, reservations } from '../db/schema.js'

const limitedCabins = CABIN_IDS.filter((id) => CABINS[id].perMission !== undefined)

/** Upcoming departures with live seat and cabin availability. */
export async function listMissions(db: Db, tier?: TierId): Promise<Mission[]> {
  const rows = await db
    .select({
      id: missions.id,
      code: missions.code,
      tier: missions.tier,
      launchAt: missions.launchAt,
      returnAt: missions.returnAt,
      seatsTotal: missions.seatsTotal,
      seatsTaken: sql<number>`coalesce(sum(${reservations.guests}), 0)::int`,
    })
    .from(missions)
    .leftJoin(reservations, eq(reservations.missionId, missions.id))
    .where(and(gt(missions.launchAt, sql`now()`), tier ? eq(missions.tier, tier) : undefined))
    .groupBy(missions.id)
    .orderBy(asc(missions.launchAt))

  const cabinCounts = await countLimitedCabins(db)

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    tier: row.tier,
    launchAt: row.launchAt.toISOString(),
    returnAt: row.returnAt.toISOString(),
    seatsTotal: row.seatsTotal,
    seatsLeft: Math.max(0, row.seatsTotal - row.seatsTaken),
    soldOutCabins: limitedCabins.filter(
      (cabin) => (cabinCounts.get(`${row.id}:${cabin}`) ?? 0) >= CABINS[cabin].perMission!,
    ),
  }))
}

async function countLimitedCabins(db: Db) {
  const counts = new Map<string, number>()
  if (limitedCabins.length === 0) return counts

  const rows = await db
    .select({
      missionId: reservations.missionId,
      cabin: reservations.cabin,
      count: sql<number>`count(*)::int`,
    })
    .from(reservations)
    .where(inArray(reservations.cabin, limitedCabins))
    .groupBy(reservations.missionId, reservations.cabin)

  for (const row of rows) counts.set(`${row.missionId}:${row.cabin}`, row.count)
  return counts
}
