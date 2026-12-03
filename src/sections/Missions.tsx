import { TIER_IDS, TIERS, type Tier } from '@shared/catalog'
import type { Mission } from '@shared/reservation'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { useMissions } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatDate, formatUsdCompact } from '@/lib/format'

const FEATURED = 'zenith'

type Availability = ReturnType<typeof useMissions>

function NextDeparture({ tier, availability }: { tier: Tier; availability: Availability }) {
  if (availability.status === 'loading') {
    return (
      <div aria-hidden="true" className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded bg-ink/10" />
        <div className="h-4 w-40 animate-pulse rounded bg-ink/10" />
      </div>
    )
  }
  if (availability.status === 'error') {
    return <p className="text-sm text-ink-faint">Live availability is unavailable right now.</p>
  }

  const next = availability.missions.find(
    (mission: Mission) => mission.tier === tier.id && mission.seatsLeft > 0,
  )
  return (
    <div className="space-y-1.5">
      <p className="font-mono text-eyebrow text-ink-faint uppercase">Next departure</p>
      {next ? (
        <p className="text-sm">
          {formatDate(next.launchAt)}
          <span className="text-ink-muted">
            {' · '}
            {next.seatsLeft} of {next.seatsTotal} seats left
          </span>
        </p>
      ) : (
        <p className="text-sm text-ink-muted">2031 departures fully booked — join the waitlist</p>
      )}
    </div>
  )
}

function TierCard({ tier, availability }: { tier: Tier; availability: Availability }) {
  const featured = tier.id === FEATURED
  return (
    <article
      data-reveal
      className={cn(
        'relative flex flex-col rounded-3xl border p-7 sm:p-9',
        featured ? 'border-sun/40 bg-sun-soft' : 'border-line bg-surface/40',
      )}
      aria-labelledby={`tier-${tier.id}`}
    >
      {featured && (
        <p className="absolute top-7 right-7 rounded-full border border-sun/40 px-3 py-1 font-mono text-[0.625rem] tracking-[0.16em] text-sun uppercase sm:top-9 sm:right-9">
          Most requested
        </p>
      )}

      <h3 id={`tier-${tier.id}`} className="font-display text-display-md">
        {tier.name}
      </h3>
      <p className="mt-2 text-ink-muted">{tier.tagline}</p>

      <p className="mt-10 flex items-baseline gap-3">
        <span className="font-display text-5xl tracking-tight">
          {formatUsdCompact(tier.priceUsd)}
        </span>
        <span className="text-sm text-ink-muted">per guest</span>
      </p>
      <p className="mt-2 font-mono text-eyebrow text-ink-faint uppercase">
        7 nights · {tier.seats} guests per departure
      </p>

      <ul className="mt-8 flex-1 divide-y divide-line border-y border-line">
        {tier.highlights.map((highlight) => (
          <li key={highlight} className="flex gap-3 py-3.5 text-sm text-ink-muted">
            <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-sun" />
            {highlight}
          </li>
        ))}
      </ul>

      <div className="mt-8 min-h-12">
        <NextDeparture tier={tier} availability={availability} />
      </div>

      <ButtonLink
        href={`/reserve?tier=${tier.id}`}
        variant={featured ? 'primary' : 'ghost'}
        arrow
        className="mt-8 w-full"
      >
        Reserve {tier.name}
      </ButtonLink>
    </article>
  )
}

export function Missions() {
  const availability = useMissions()

  return (
    <Section id="missions" aria-labelledby="missions-title">
      <Container>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5" data-reveal>
            <Eyebrow index={4}>Missions</Eyebrow>
            <Heading id="missions-title">
              Three ways <em>to go up.</em>
            </Heading>
          </div>
          <p
            className="max-w-md self-end text-lead text-ink-muted lg:col-span-5 lg:col-start-8"
            data-reveal
          >
            Every mission is seven nights aboard Veyra Station. What changes is how much of it is
            yours.
          </p>
        </div>

        <div className="mt-16 grid gap-5 lg:mt-20 lg:grid-cols-3">
          {TIER_IDS.map((id) => (
            <TierCard key={id} tier={TIERS[id]} availability={availability} />
          ))}
        </div>

        <p className="mt-8 text-sm text-ink-faint">
          Prices per guest, before cabin supplements. Reserving a seat is free and non-binding — a
          mission concierge contacts you within 48 hours.
        </p>
      </Container>
    </Section>
  )
}
