import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { MobileMenu } from '@/components/MobileMenu'
import { navLinks } from '@/components/navLinks'
import { Wordmark } from '@/components/Wordmark'

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 animate-fade [animation-delay:500ms]">
      <Container className="flex h-20 items-center justify-between gap-6 md:h-24">
        <a href="#top">
          <Wordmark />
          <span className="sr-only">, home</span>
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-10 text-sm text-ink-muted">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors duration-500 hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-4">
          <ButtonLink href="/reserve" variant="ghost" className="h-10 px-5 text-xs">
            Reserve a seat
          </ButtonLink>
          <MobileMenu />
        </div>
      </Container>
    </header>
  )
}
