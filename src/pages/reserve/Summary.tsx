import { useWatch } from 'react-hook-form'
import { CABINS, quote, TIERS } from '@shared/catalog'
import type { Mission, ReservationInput } from '@shared/reservation'
import { formatDate, formatUsd } from '@/lib/format'

/** Live booking summary — updates as the guest picks a departure, cabin and party size. */
export function Summary({ mission }: { mission: Mission | undefined }) {
  const cabin = useWatch<ReservationInput, 'cabin'>({ name: 'cabin' })
  const guests = Number(useWatch<ReservationInput, 'guests'>({ name: 'guests' }) ?? 1)
  const price = mission && cabin ? quote(mission.tier, cabin, guests) : undefined

  const rows: Array<[string, string]> = [
    ['Departure', mission ? formatDate(mission.launchAt) : '—'],
    ['Mission', mission ? `${mission.code} · ${TIERS[mission.tier].name}` : '—'],
    ['Return', mission ? formatDate(mission.returnAt) : '—'],
    ['Cabin', cabin ? CABINS[cabin].name : '—'],
    ['Guests', cabin ? String(guests) : '—'],
  ]

  return (
    <aside
      aria-label="Booking summary"
      className="rounded-3xl border border-line bg-surface/40 p-6 sm:p-8"
    >
      <p className="font-mono text-eyebrow text-ink-muted uppercase">Your mission</p>
      <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>

      <div aria-live="polite" className="mt-6 space-y-2 text-sm tabular-nums">
        {price ? (
          <>
            <p className="flex justify-between text-ink-muted">
              <span>
                {formatUsd(price.perGuestUsd)} × {price.guests}
              </span>
              <span>{formatUsd(price.perGuestUsd * price.guests)}</span>
            </p>
            <p className="flex justify-between text-ink-muted">
              <span>Cabin supplement</span>
              <span>
                {price.cabinSupplementUsd ? formatUsd(price.cabinSupplementUsd) : 'Included'}
              </span>
            </p>
            <p className="flex items-baseline justify-between pt-4">
              <span>Total</span>
              <span className="font-display text-4xl">{formatUsd(price.totalUsd)}</span>
            </p>
          </>
        ) : (
          <p className="text-ink-faint">Choose a departure and cabin to see your price.</p>
        )}
      </div>

      <p className="mt-6 border-t border-line pt-6 text-xs text-ink-faint">
        Reserving is free and non-binding. Nothing is charged today.
      </p>
    </aside>
  )
}
