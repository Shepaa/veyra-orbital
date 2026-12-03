import type { ApiError } from '../shared/reservation.js'

/** An error that maps 1:1 to an HTTP response. Anything else becomes a 500. */
export class HttpError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string[]>
  readonly headers?: Record<string, string>

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string[]>,
    headers?: Record<string, string>,
  ) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
    this.headers = headers
  }
}

export function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
}

const MAX_BODY_BYTES = 16 * 1024

const tooLarge = () => new HttpError(413, 'payload_too_large', 'Request body is too large')

/**
 * Reads a JSON body with a hard byte cap. The declared Content-Length is checked before reading,
 * and the stream is cut off at the cap regardless — a lying or chunked client can't make us
 * buffer megabytes.
 */
export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Expected an application/json body')
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) throw tooLarge()
  if (!request.body) throw new HttpError(400, 'invalid_json', 'Request body is empty')

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      throw tooLarge()
    }
    chunks.push(value)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'invalid_json', 'Request body is not valid JSON')
  }
}

/**
 * CSRF guard for state-changing requests: browsers always send Origin on cross-site POSTs, so a
 * mismatching Origin means another site is submitting on a visitor's behalf. Requests without an
 * Origin (curl, server-to-server) aren't a CSRF vector and are left to the rate limiter.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    originHost = ''
  }
  if (!host || originHost !== host) {
    throw new HttpError(403, 'forbidden_origin', 'Cross-site requests are not allowed')
  }
}

/**
 * Client IP as seen by Vercel's edge. Vercel overwrites x-real-ip / x-forwarded-for with the real
 * connecting address, so clients can't spoof them in production.
 */
export function clientIp(request: Request) {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'local'
  )
}

/** Wraps a handler so every failure becomes a consistent `ApiError` JSON response. */
export function handle(fn: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await fn(request)
    } catch (error) {
      if (error instanceof HttpError) {
        const body: ApiError = {
          error: { code: error.code, message: error.message, fields: error.fields },
        }
        return json(body, error.status, error.headers)
      }
      console.error(error)
      const body: ApiError = {
        error: {
          code: 'internal_error',
          message: 'Something went wrong on our side. Please try again.',
        },
      }
      return json(body, 500)
    }
  }
}
