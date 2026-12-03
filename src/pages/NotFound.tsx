import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Photo } from '@/components/ui/Photo'
import { Wordmark } from '@/components/Wordmark'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function NotFound({ pathname }: { pathname: string }) {
  useDocumentTitle('Lost in orbit')

  return (
    <div className="grain relative isolate flex min-h-dvh flex-col overflow-hidden">
      {/* Phones: the shot fills the top of the screen and dissolves before the copy starts. */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[60dvh] [mask-image:linear-gradient(black_55%,transparent)] md:inset-0 md:h-auto md:[mask-image:none]">
        <Photo
          name="journey-orbit"
          width={1376}
          height={768}
          smallWidth={800}
          sizes="(min-width: 768px) 100vw, 180vw"
          alt=""
          loading="eager"
          className="object-[64%_center] opacity-70 md:object-[70%_center]"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-void)_10%,transparent_75%),linear-gradient(0deg,var(--color-void),transparent_45%)]"
      />

      <header>
        <Container className="flex h-20 items-center md:h-24">
          <a href="/">
            <Wordmark />
            <span className="sr-only">, home</span>
          </a>
        </Container>
      </header>

      <main className="flex flex-1 items-end pb-16 md:items-center md:pb-24">
        <Container>
          <div className="max-w-2xl animate-rise space-y-8">
            <Eyebrow>
              <span className="text-sun">404</span> <span aria-hidden="true">—</span> Signal lost
            </Eyebrow>
            <Heading as="h1" size="xl">
              This page drifted <em>out of orbit.</em>
            </Heading>
            <p className="max-w-md text-lead text-ink-muted">
              Nothing answers at{' '}
              <span className="font-mono text-[0.85em] break-all text-ink">{pathname}</span>. The
              station, though, is right where we left it.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/" arrow>
                Return to Earth
              </ButtonLink>
              <ButtonLink href="/reserve" variant="ghost">
                Reserve a seat
              </ButtonLink>
            </div>
          </div>
        </Container>
      </main>
    </div>
  )
}
