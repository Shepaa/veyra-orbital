import { z } from 'zod'
import { TIER_IDS } from '../shared/catalog.js'
import { createDb } from '../db/client.js'
import { listMissions } from '../server/missions.js'
import { clientIp, handle, HttpError, json } from '../server/http.js'
import { enforceRateLimits, LIMITS } from '../server/rateLimit.js'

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
    await enforceRateLimits(db, clientIp(request), [LIMITS.missions])
    const missions = await listMissions(db, query.data.tier)
    // Availability must be live: a cached response would offer seats that were just sold.
    // json() already sends Cache-Control: no-store.
    return json({ missions })
  } finally {
    await pool.end()
  }
})
