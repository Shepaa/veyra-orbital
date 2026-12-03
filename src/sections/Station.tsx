import { CABIN_IDS, CABINS, type CabinId } from '@shared/catalog'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Photo } from '@/components/ui/Photo'
import { Section } from '@/components/ui/Section'
import { cn } from '@/lib/cn'
import { formatUsdCompact } from '@/lib/format'

const cabinImage: Record<CabinId, { name: string; alt: string }> = {
  pod: {
    name: 'cabin-pod',
    alt: 'A compact sleeping pod with cream padded walls and a round porthole showing Earth',
  },
  cupola: {
    name: 'cabin-cupola',
    alt: 'A pale oak suite with two lounge chairs beneath a large domed window over Earth',
  },
  observatory: {
    name: 'cabin-observatory',
    alt: 'A dim lounge with curved floor-to-ceiling glass facing the night side of Earth and an aurora',
  },
}

const experiences = [
  {
    title: 'Step outside',
    copy: 'A tethered spacewalk beside a flight engineer — the planet below, nothing above. Included with Zenith and Apogee.',
    image: 'exp-spacewalk',
    alt: 'A guest in a white spacesuit floating outside the station above a sunrise on Earth',
  },
  {
    title: 'Dine above the clouds',
    copy: 'A tasting menu designed for microgravity, served at a table that faces the window. Wine arrives as floating spheres.',
    image: 'exp-dining',
    alt: 'A table for two before a large window over Earth, with wine droplets floating as spheres',
  },
  {
    title: 'Watch the weather form',
    copy: 'Hurricanes, auroras, lightning storms rolling across continents. A crew scientist tells you what you are looking at.',
    image: 'exp-earthwatch',
    alt: 'A guest resting her hand on a station window above a hurricane spiral over a turquoise ocean',
  },
]

const facts = [
  ['16', 'Sunrises a day'],
  ['3', 'Earth-facing cupolas'],
  ['8', 'Guests aboard, at most'],
  ['2', 'Astronauts on every mission'],
] as const

function cabinPrice(id: CabinId) {
  const { supplementUsd } = CABINS[id]
  return supplementUsd === 0 ? 'Included' : `+${formatUsdCompact(supplementUsd)}`
}

export function Station() {
  return (
    <Section id="station" aria-labelledby="station-title">
      <Container>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6" data-reveal>
            <Eyebrow index={2}>The station</Eyebrow>
            <Heading id="station-title">
              A room <em>with a view.</em>
            </Heading>
          </div>
          <p
            className="max-w-md self-end text-lead text-ink-muted lg:col-span-5 lg:col-start-8"
            data-reveal
          >
            Veyra Station turns once around the Earth every 92 minutes. Every cabin is built around
            a window.
          </p>
        </div>

        {/* Cabins */}
        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-5 lg:mt-24">
          {CABIN_IDS.map((id) => {
            const cabin = CABINS[id]
            return (
              <article key={id} className="group" data-reveal aria-labelledby={`cabin-${id}`}>
                <div className="aspect-4/5 overflow-hidden rounded-3xl bg-abyss">
                  <Photo
                    name={cabinImage[id].name}
                    alt={cabinImage[id].alt}
                    width={928}
                    height={1152}
                    smallWidth={560}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="transition-transform duration-[1600ms] ease-orbit group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-6 flex items-baseline justify-between gap-4">
                  <h3 id={`cabin-${id}`} className="font-display text-3xl">
                    {cabin.name}
                  </h3>
                  <p className="font-mono text-eyebrow text-sun uppercase">{cabinPrice(id)}</p>
                </div>
                <p className="mt-3 text-ink-muted">{cabin.description}</p>
                <p className="mt-4 font-mono text-eyebrow text-ink-faint uppercase">
                  Up to {cabin.maxGuests} {cabin.maxGuests === 1 ? 'guest' : 'guests'}
                  {cabin.perMission && ` · ${cabin.perMission} per station`}
                </p>
              </article>
            )
          })}
        </div>

        {/* Facts */}
        <dl className="mt-24 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line lg:mt-32 lg:grid-cols-4">
          {facts.map(([value, label]) => (
            <div key={label} className="bg-void p-6 sm:p-8" data-reveal>
              <dt className="font-mono text-eyebrow text-ink-muted uppercase">{label}</dt>
              <dd className="mt-6 font-display text-display-lg text-ink">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Experiences — staggered editorial columns */}
        <div className="mt-24 lg:mt-32">
          <h3 className="max-w-md font-display text-display-md" data-reveal>
            How the days <em className="text-sun italic">unfold.</em>
          </h3>
          <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-6">
            {experiences.map((item, i) => (
              <article
                key={item.title}
                className={cn('space-y-5', i === 1 && 'md:mt-24', i === 2 && 'md:mt-12')}
                data-reveal
              >
                <div className="aspect-4/5 overflow-hidden rounded-3xl bg-abyss">
                  <Photo
                    name={item.image}
                    alt={item.alt}
                    width={928}
                    height={1152}
                    smallWidth={560}
                    sizes="(min-width: 768px) 33vw, 100vw"
                  />
                </div>
                <h4 className="text-xl">{item.title}</h4>
                <p className="text-ink-muted">{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  )
}
