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
 * or a double click can never create two bookings. The key only rotates after a success.
 */
export function useSubmitReservation() {
  const [state, setState] = useState<SubmitState>({ status: 'idle' })
  const idempotencyKey = useRef(crypto.randomUUID())

  async function submit(values: Reservation) {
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
          body: JSON.stringify(values),
        },
      )
      idempotencyKey.current = crypto.randomUUID()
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
