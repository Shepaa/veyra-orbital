import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as schema from './schema.js'

/**
 * Neon serverless driver over WebSockets (Pool), not HTTP: the reservation endpoint needs an
 * interactive transaction with row locking, which the HTTP driver can't do.
 * Node 22 ships a global WebSocket, so no `ws` polyfill is needed.
 *
 * Create one per request and close it when done — serverless functions must not keep
 * connections open between invocations.
 */
export function createDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')

  const pool = new Pool({ connectionString: url })
  return { db: drizzle({ client: pool, schema, casing: 'snake_case' }), pool }
}

export type Db = ReturnType<typeof createDb>['db']
