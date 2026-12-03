import { useEffect, useState } from 'react'
import type { ApiError, Mission } from '@shared/reservation'

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string[]>

  constructor(status: number, body: ApiError | null) {
    super(body?.error.message ?? 'Something went wrong. Please try again.')
    this.status = status
    this.code = body?.error.code ?? 'network_error'
    this.fields = body?.error.fields
  }
}

/** fetch + JSON with the API's error shape turned into a typed exception. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    throw new ApiRequestError(0, {
      error: {
        code: 'network_error',
        message: 'We couldn’t reach our servers. Check your connection.',
      },
    })
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new ApiRequestError(response.status, body as ApiError | null)
  return body as T
}

type MissionsState =
  | { status: 'loading' }
  | { status: 'error'; error: ApiRequestError }
  | { status: 'success'; missions: Mission[] }

/** Upcoming departures with live availability. `reload()` re-fetches (e.g. after an error). */
export function useMissions() {
  const [state, setState] = useState<MissionsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    request<{ missions: Mission[] }>('/api/missions', { cache: 'no-store' })
      .then(({ missions }) => !cancelled && setState({ status: 'success', missions }))
      .catch((error: ApiRequestError) => !cancelled && setState({ status: 'error', error }))
    return () => {
      cancelled = true
    }
  }, [attempt])

  const reload = () => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  return { ...state, reload }
}
