import { z } from 'zod'
import { TIER_IDS } from '../shared/catalog.js'
import { createDb } from '../db/client.js'
import { listMissions } from '../server/missions.js'
import { handle, HttpError, json } from '../server/http.js'

const querySchema = z.object({ tier: z.enum(TIER_IDS).optional() })

/** GET /api/missions?tier=zenith — upcoming departures with live availability. */
export const GET = handle(async (request) => {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  const query = querySchema.safeParse(params)
  if (!query.success) {
    throw new HttpError(
      400,
      'invalid_query',
      'Unknown tier',
      z.flattenError(query.error).fieldErrors,
    )
  }

  const { db, pool } = createDb()
  try {
    const missions = await listMissions(db, query.data.tier)
    // Availability changes with every booking, so only a short shared cache.
    return json({ missions }, 200, {
      'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=30',
    })
  } finally {
    await pool.end()
  }
})
