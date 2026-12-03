import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { navLinks } from '@/components/navLinks'

const YEAR = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className="border-t border-line pt-24 pb-10 md:pt-32">
      <Container>
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row md:items-end">
          <p className="max-w-[14ch] font-display text-display-lg">
            The view is <em className="text-sun">waiting.</em>
          </p>
          <ButtonLink href="/reserve" arrow>
            Reserve a seat
          </ButtonLink>
        </div>

        <div className="mt-24 grid gap-10 border-t border-line pt-10 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="flex items-baseline gap-2">
              <span className="font-display text-2xl">Veyra</span>
              <span className="font-mono text-[0.625rem] tracking-[0.24em] text-ink-muted uppercase">
                Orbital
              </span>
            </p>
            <p className="max-w-[26ch] text-ink-muted">
              Seven nights in low Earth orbit. First departures March 2031.
            </p>
          </div>

          <nav aria-label="Footer">
            <ul className="space-y-2.5 text-ink-muted">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="transition-colors hover:text-ink">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-2.5 text-ink-muted">
            <p>
              <a href="mailto:concierge@veyra.space" className="transition-colors hover:text-ink">
                concierge@veyra.space
              </a>
            </p>
            <p>Guiana Space Centre, Kourou</p>
          </div>

          <p className="text-ink-faint">
            Veyra Orbital is a fictional company — a concept project. Earth textures by{' '}
            <a
              href="https://www.solarsystemscope.com/textures/"
              className="underline underline-offset-4 hover:text-ink"
            >
              Solar System Scope
            </a>{' '}
            (CC BY 4.0).
          </p>
        </div>

        <p className="mt-16 font-mono text-[0.6875rem] tracking-[0.14em] text-ink-faint uppercase">
          © {YEAR} Veyra Orbital
        </p>
      </Container>
    </footer>
  )
}
