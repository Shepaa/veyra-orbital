import { Button, ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'

// Temporary style guide — replaced by the landing page in step 5.
const swatches = [
  ['void', 'bg-void'],
  ['abyss', 'bg-abyss'],
  ['surface', 'bg-surface'],
  ['surface-raised', 'bg-surface-raised'],
  ['ink', 'bg-ink'],
  ['sun', 'bg-sun'],
  ['atmosphere', 'bg-atmosphere'],
  ['danger', 'bg-danger'],
  ['success', 'bg-success'],
] as const

export default function App() {
  return (
    <main>
      <Section>
        <Container className="space-y-8">
          <Eyebrow index={1}>Design system</Eyebrow>
          <Heading as="h1" size="2xl">
            A week above <em>the world</em>
          </Heading>
          <p className="max-w-xl text-lead text-ink-muted">
            Seven days aboard a private station, 400 kilometres up. Sixteen sunrises a day, and
            nothing between you and the Earth but glass.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button arrow>Reserve a seat</Button>
            <ButtonLink href="#tiers" variant="ghost">
              Explore missions
            </ButtonLink>
            <Button disabled>Disabled</Button>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container className="space-y-10">
          <Eyebrow index={2}>Type scale</Eyebrow>
          <Heading size="xl">Display XL — Orbit</Heading>
          <Heading size="lg">
            Display LG — <em>Station</em>
          </Heading>
          <Heading size="md">Display MD — Return</Heading>
          <p className="max-w-prose text-ink-muted">
            Body — Geist. Launch from Kourou at dawn; eight and a half minutes later the sky turns
            black and stays that way. Altitude 408 km · 27,600 km/h · 92 min per orbit.
          </p>
          <p className="font-mono text-sm text-ink-faint">MONO — 51.6° INCLINATION / T+00:08:30</p>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container className="space-y-10">
          <Eyebrow index={3}>Color</Eyebrow>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {swatches.map(([name, cls]) => (
              <li key={name} className="space-y-3">
                <div className={`aspect-[4/3] rounded-lg border border-line ${cls}`} />
                <p className="font-mono text-xs text-ink-muted">{name}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
    </main>
  )
}
