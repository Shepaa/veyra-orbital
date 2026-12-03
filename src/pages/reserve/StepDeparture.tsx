import { useFormContext } from 'react-hook-form'
import { TIER_IDS, TIERS, type TierId } from '@shared/catalog'
import type { Mission, ReservationInput } from '@shared/reservation'
import { Button } from '@/components/ui/Button'
import type { useMissions } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatUsdCompact } from '@/lib/format'

type Props = {
  missions: ReturnType<typeof useMissions>
  tier: TierId | 'all'
  onTierChange: (tier: TierId | 'all') => void
}

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'UTC' })
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' })
const year = new Intl.DateTimeFormat('en-GB', { year: 'numeric', timeZone: 'UTC' })

function MissionOption({ mission }: { mission: Mission }) {
  const { register } = useFormContext<ReservationInput>()
  const soldOut = mission.seatsLeft === 0
  const tier = TIERS[mission.tier]
  const launch = new Date(mission.launchAt)

  return (
    <label
      className={cn(
        'group relative flex cursor-pointer flex-col rounded-3xl border border-line bg-surface/40 p-6 transition-colors duration-300',
        'hover:border-line-strong has-checked:border-sun has-checked:bg-sun-soft',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-sun',
        soldOut && 'cursor-not-allowed opacity-50 hover:border-line',
      )}
    >
      <input
        type="radio"
        value={mission.id}
        disabled={soldOut}
        className="sr-only"
        {...register('missionId')}
      />
      <span className="flex items-start justify-between gap-4">
        <span className="font-mono text-eyebrow text-ink-muted uppercase">
          {mission.code} · {tier.name}
        </span>
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-full border border-line-strong transition-colors group-has-checked:border-sun"
        >
          <span className="size-2.5 scale-0 rounded-full bg-sun transition-transform duration-300 group-has-checked:scale-100" />
        </span>
      </span>
      <span className="mt-6 flex items-baseline gap-3">
        <span className="font-display text-5xl leading-none">{day.format(launch)}</span>
        <span className="text-lg">
          {month.format(launch)} <span className="text-ink-muted">{year.format(launch)}</span>
        </span>
      </span>
      <span className="mt-6 flex items-center justify-between gap-4 text-sm">
        <span className="text-ink-muted">From {formatUsdCompact(tier.priceUsd)} per guest</span>
        <span className={cn(soldOut ? 'text-ink-faint' : mission.seatsLeft <= 2 && 'text-sun')}>
          {soldOut ? 'Sold out' : `${mission.seatsLeft} of ${mission.seatsTotal} seats left`}
        </span>
      </span>
    </label>
  )
}

export function StepDeparture({ missions, tier, onTierChange }: Props) {
  const {
    formState: { errors },
  } = useFormContext<ReservationInput>()

  const filters: Array<TierId | 'all'> = ['all', ...TIER_IDS]

  return (
    <div className="space-y-8">
      <div role="group" aria-label="Filter by mission tier" className="flex flex-wrap gap-2">
        {filters.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tier === id}
            onClick={() => onTierChange(id)}
            className={cn(
              'h-9 rounded-full border px-4 text-sm transition-colors duration-300',
              tier === id
                ? 'border-ink bg-ink text-void'
                : 'border-line-strong text-ink-muted hover:text-ink',
            )}
          >
            {id === 'all' ? 'All missions' : TIERS[id].name}
          </button>
        ))}
      </div>

      {missions.status === 'loading' && (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading departures">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-3xl bg-surface" />
          ))}
        </div>
      )}

      {missions.status === 'error' && (
        <div role="alert" className="space-y-4 rounded-3xl border border-danger/40 p-6">
          <p>We couldn’t load the 2031 manifest. {missions.error.message}</p>
          <Button variant="ghost" onClick={missions.reload}>
            Try again
          </Button>
        </div>
      )}

      {missions.status === 'success' && (
        <fieldset>
          <legend className="sr-only">Departure date</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {missions.missions
              .filter((mission) => tier === 'all' || mission.tier === tier)
              .map((mission) => (
                <MissionOption key={mission.id} mission={mission} />
              ))}
          </div>
          {errors.missionId && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {errors.missionId.message}
            </p>
          )}
        </fieldset>
      )}
    </div>
  )
}
