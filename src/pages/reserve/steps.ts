import type { ReservationInput } from '@shared/reservation'

export type StepId = 'departure' | 'cabin' | 'details' | 'review'

export const STEPS: Array<{ id: StepId; title: string; fields: Array<keyof ReservationInput> }> = [
  { id: 'departure', title: 'Departure', fields: ['missionId'] },
  { id: 'cabin', title: 'Cabin', fields: ['cabin', 'guests'] },
  {
    id: 'details',
    title: 'Your details',
    fields: ['firstName', 'lastName', 'email', 'country', 'phone', 'dateOfBirth', 'notes'],
  },
  { id: 'review', title: 'Confirm', fields: [] },
]

/** Index of the first step that owns any of the given fields (used to jump to server errors). */
export function stepOfFields(fields: string[]) {
  const index = STEPS.findIndex((step) => step.fields.some((f) => fields.includes(f)))
  return index === -1 ? STEPS.length - 1 : index
}
