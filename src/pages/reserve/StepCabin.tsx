import { useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { CABIN_IDS, CABINS, quote, type CabinId } from '@shared/catalog'
import type { Mission, ReservationInput } from '@shared/reservation'
import { cn } from '@/lib/cn'
import { formatUsdCompact } from '@/lib/format'

const images: Record<CabinId, string> = {
  pod: 'cabin-pod',
  cupola: 'cabin-cupola',
  observatory: 'cabin-observatory',
}

export function StepCabin({ mission }: { mission: Mission }) {
  const {
    register,
    setValue,
    formState: { errors },
  } = useFormContext<ReservationInput>()
  const cabin = useWatch<ReservationInput, 'cabin'>({ name: 'cabin' })
  const guests = Number(useWatch<ReservationInput, 'guests'>({ name: 'guests' }) ?? 1)

  // Guests are capped by the cabin and by seats left on the departure.
  const maxGuests = Math.min(cabin ? CABINS[cabin].maxGuests : 2, mission.seatsLeft)
  useEffect(() => {
    if (guests > maxGuests)
      // Radio values are strings; keep the form value a string so the right option stays checked.
      setValue('guests', String(maxGuests), { shouldValidate: true })
  }, [guests, maxGuests, setValue])

  return (
    <div className="space-y-10">
      <fieldset>
        <legend className="mb-4 text-sm text-ink-muted">Choose your cabin</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {CABIN_IDS.map((id) => {
            const option = CABINS[id]
            const unavailable = mission.soldOutCabins.includes(id)
            const price = quote(mission.tier, id, 1).cabinSupplementUsd
            return (
              <label
                key={id}
                className={cn(
                  'group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-line bg-surface/40 transition-colors duration-300',
                  'hover:border-line-strong has-checked:border-sun has-checked:bg-sun-soft',
                  'has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-sun',
                  unavailable && 'cursor-not-allowed opacity-50 hover:border-line',
                )}
              >
                <input
                  type="radio"
                  value={id}
                  disabled={unavailable}
                  className="sr-only"
                  {...register('cabin')}
                />
                <span className="aspect-4/3 overflow-hidden">
                  <img
                    src={`/images/${images[id]}-sm.webp`}
                    alt=""
                    width={560}
                    height={695}
                    className="size-full object-cover transition-transform duration-700 ease-orbit group-hover:scale-105"
                  />
                </span>
                <span className="flex flex-1 flex-col gap-2 p-5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-2xl">{option.name}</span>
                    <span className="shrink-0 font-mono text-eyebrow text-sun uppercase">
                      {unavailable
                        ? 'Taken'
                        : price === 0
                          ? 'Included'
                          : `+${formatUsdCompact(price)}`}
                    </span>
                  </span>
                  <span className="text-sm text-ink-muted">{option.description}</span>
                  <span className="mt-auto pt-2 font-mono text-eyebrow text-ink-faint uppercase">
                    Up to {option.maxGuests} {option.maxGuests === 1 ? 'guest' : 'guests'}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
        {errors.cabin && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {errors.cabin.message}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-4 text-sm text-ink-muted">Guests in this cabin</legend>
        <div className="inline-flex rounded-full border border-line-strong p-1">
          {[1, 2].map((n) => (
            <label
              key={n}
              className={cn(
                'cursor-pointer rounded-full px-6 py-2.5 text-sm transition-colors duration-300',
                'has-checked:bg-ink has-checked:text-void has-focus-visible:outline-2 has-focus-visible:outline-sun',
                n > maxGuests && 'cursor-not-allowed text-ink-faint',
              )}
            >
              <input
                type="radio"
                value={n}
                disabled={n > maxGuests}
                className="sr-only"
                {...register('guests')}
              />
              {n} {n === 1 ? 'guest' : 'guests'}
            </label>
          ))}
        </div>
        {maxGuests < 2 && (
          <p className="mt-3 text-sm text-ink-faint">
            {mission.seatsLeft < 2
              ? 'Only one seat is left on this departure.'
              : 'The Orbital Pod is a single cabin.'}
          </p>
        )}
        {errors.guests && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {errors.guests.message}
          </p>
        )}
      </fieldset>
    </div>
  )
}
