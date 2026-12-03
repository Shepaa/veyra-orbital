import type { ApiError } from '../shared/reservation.js'

/** An error that maps 1:1 to an HTTP response. Anything else becomes a 500. */
export class HttpError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string[]>

  constructor(status: number, code: string, message: string, fields?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
}

const MAX_BODY_BYTES = 16 * 1024

export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Expected an application/json body')
  }
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) {
    throw new HttpError(413, 'payload_too_large', 'Request body is too large')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'invalid_json', 'Request body is not valid JSON')
  }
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
        return json(body, error.status)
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
