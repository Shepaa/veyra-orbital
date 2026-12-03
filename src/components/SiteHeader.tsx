import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'

const links = [
  { href: '#journey', label: 'Journey' },
  { href: '#station', label: 'Station' },
  { href: '#missions', label: 'Missions' },
  { href: '#faq', label: 'FAQ' },
]

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 animate-fade [animation-delay:900ms]">
      <Container className="flex h-20 items-center justify-between gap-6 md:h-24">
        <a href="#top" className="flex items-baseline gap-2" aria-label="Veyra Orbital — home">
          <span className="font-display text-2xl tracking-tight">Veyra</span>
          <span className="font-mono text-[0.625rem] tracking-[0.24em] text-ink-muted uppercase">
            Orbital
          </span>
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-10 text-sm text-ink-muted">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors duration-500 hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <ButtonLink href="#reserve" variant="ghost" className="h-10 px-5 text-xs">
          Reserve a seat
        </ButtonLink>
      </Container>
    </header>
  )
}
