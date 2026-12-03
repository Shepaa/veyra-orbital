import { useRef, useState } from 'react'
import type { Reservation, ReservationCreated } from '@shared/reservation'
import { ApiRequestError, request } from '@/lib/api'

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; error: ApiRequestError }
  | { status: 'success'; reservation: ReservationCreated }

/**
 * Posts the reservation with one Idempotency-Key per booking attempt: a retry after a timeout
 * or a double click can never create two bookings. The key rotates after a success, and when
 * the details change between attempts (otherwise a lost response followed by an edit would
 * replay the original booking instead of making the edited one).
 */
export function useSubmitReservation() {
  const [state, setState] = useState<SubmitState>({ status: 'idle' })
  const idempotencyKey = useRef(crypto.randomUUID())
  const lastBody = useRef<string | null>(null)

  async function submit(values: Reservation) {
    const body = JSON.stringify(values)
    if (lastBody.current !== null && lastBody.current !== body) {
      idempotencyKey.current = crypto.randomUUID()
    }
    lastBody.current = body
    setState({ status: 'submitting' })
    try {
      const { reservation } = await request<{ reservation: ReservationCreated }>(
        '/api/reservations',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'idempotency-key': idempotencyKey.current,
          },
          body,
        },
      )
      idempotencyKey.current = crypto.randomUUID()
      lastBody.current = null
      setState({ status: 'success', reservation })
      return { ok: true as const, reservation }
    } catch (error) {
      const apiError = error instanceof ApiRequestError ? error : new ApiRequestError(0, null)
      setState({ status: 'error', error: apiError })
      return { ok: false as const, error: apiError }
    }
  }

  const reset = () => setState({ status: 'idle' })

  return { state, submit, reset }
}
