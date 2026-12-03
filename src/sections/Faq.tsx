import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'

const faqs = [
  {
    q: 'Do I need any astronaut experience?',
    a: 'None. Twelve weeks before launch you begin a private preparation programme — mostly at home, with two short residencies at our training centre covering g-force, microgravity and safety drills.',
  },
  {
    q: 'Who can fly?',
    a: 'Guests aged 18 to 75 who pass an aviation-grade medical assessment. Our flight surgeons review every application individually; many common conditions are not a barrier.',
  },
  {
    q: 'How safe is it?',
    a: 'The crew vehicle has an independent launch-abort system active from the pad to orbit, and the station keeps a docked return vehicle at all times. Every mission flies with two professional astronauts.',
  },
  {
    q: 'Where do missions launch from?',
    a: 'From the Guiana Space Centre in Kourou, French Guiana. Its position near the equator gives a smoother ride to orbit. Guests arrive five days before launch; family can watch from a private viewing site.',
  },
  {
    q: 'Can I travel with someone?',
    a: 'Yes. The Cupola and Observatory Suites are built for two, and each guest receives their own preparation programme. For an Apogee charter, the lead guest reserves online and your concierge adds the rest of your party.',
  },
  {
    q: 'What does reserving a seat commit me to?',
    a: 'Nothing yet. A reservation holds your place on a departure while your mission concierge walks you through medicals, contracts and payment. Seats are confirmed with a refundable deposit.',
  },
  {
    q: 'Will I be able to stay in touch from orbit?',
    a: 'Every cabin has high-bandwidth connectivity for calls and messages — though most guests tell us the first thing they do is switch it off and look out of the window.',
  },
]

export function Faq() {
  return (
    <Section id="faq" aria-labelledby="faq-title" className="border-t border-line">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-4" data-reveal>
          <Eyebrow index={5}>Questions</Eyebrow>
          <Heading id="faq-title" size="md">
            Before you <em>go.</em>
          </Heading>
          <p className="max-w-xs text-ink-muted">
            Anything else? Your mission concierge answers within a day:{' '}
            <a
              href="mailto:concierge@veyra.space"
              className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-sun"
            >
              concierge@veyra.space
            </a>
          </p>
        </div>

        {/* Native <details> is keyboard- and screen-reader-accessible out of the box. */}
        <div className="border-t border-line lg:col-span-7 lg:col-start-6">
          {faqs.map(({ q, a }) => (
            <details key={q} name="faq" className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg transition-colors hover:text-sun [&::-webkit-details-marker]:hidden">
                {q}
                <span
                  aria-hidden="true"
                  className="relative size-3 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform after:duration-500 after:ease-orbit group-open:after:scale-y-0"
                />
              </summary>
              <p className="max-w-prose pb-7 text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  )
}
