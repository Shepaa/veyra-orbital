import { useRef, useState } from 'react'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Photo } from '@/components/ui/Photo'
import { cn } from '@/lib/cn'
import { gsap, useGSAP } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/useReducedMotion'

const chapters = [
  {
    id: 'launch',
    title: 'Launch',
    marker: 'T–0 · Kourou',
    copy: 'Dawn over the Atlantic. Eight and a half minutes after ignition the sky turns black — and stays that way.',
    telemetry: ['T+00:08:30', 'Engine cut-off'],
    image: 'journey-launch',
    focus: '35% 50%',
  },
  {
    id: 'orbit',
    title: 'Orbit',
    marker: 'Ascent · 6 hours',
    copy: 'A slow chase around the planet while the crew lines up with the station. Your first sunrises from orbit, sixteen a day.',
    telemetry: ['408 km', '27,600 km/h'],
    image: 'journey-orbit',
    focus: '68% 50%',
  },
  {
    id: 'station',
    title: 'Station',
    marker: 'Docking · Days 1–7',
    copy: 'Soft capture, hatch open. A week aboard Veyra Station — your cabin, the cupolas, and a view no window on Earth can give you.',
    telemetry: ['7 nights', '112 sunrises'],
    image: 'journey-station',
    focus: '42% 50%',
  },
  {
    id: 'return',
    title: 'Return',
    marker: 'Splashdown · Day 8',
    copy: 'Four parachutes, a calm sea, and a recovery ship with your family on deck. Everyone comes back a little changed.',
    telemetry: ['Atlantic Ocean', 'Recovery T+40 min'],
    image: 'journey-return',
    focus: '40% 50%',
  },
] as const

export function Journey() {
  const stage = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useGSAP(
    () => {
      if (reducedMotion) return
      // Pinned scroll-scrubbed stage on tablets and up. Phones get a native swipe carousel
      // instead: pinning there fights the collapsing address bar (the frame jumps and flickers).
      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        const articles = gsap.utils.toArray<HTMLElement>('[data-chapter]')
        const images = gsap.utils.toArray<HTMLElement>('[data-chapter-image]')
        const texts = gsap.utils.toArray<HTMLElement>('[data-chapter-text]')
        const bars = gsap.utils.toArray<HTMLElement>('[data-chapter-bar]')

        // Opacity, not opacity: visibility:hidden would drop the later chapters from screen readers
        // and find-in-page until scrolled to.
        gsap.set(articles.slice(1), { opacity: 0 })
        gsap.set(bars, { scaleX: 0, transformOrigin: 'left center' })

        const timeline = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: stage.current,
            start: 'top top',
            end: () => `+=${window.innerHeight * chapters.length}`,
            pin: true,
            scrub: 0.8,
            snap: {
              snapTo: 'labels',
              directional: false,
              delay: 0.15,
              duration: { min: 0.3, max: 0.9 },
              ease: 'power2.inOut',
            },
            invalidateOnRefresh: true,
          },
        })

        timeline.addLabel('chapter-0')
        chapters.forEach((_, i) => {
          // Every chapter's photo drifts in slowly while it's on screen (Ken Burns).
          timeline.fromTo(images[i], { scale: 1.12 }, { scale: 1, duration: 1 }, i)
          timeline.to(bars[i], { scaleX: 1, duration: 1 }, i)
          if (i === 0) return
          timeline
            .to(texts[i - 1], { opacity: 0, y: -40, duration: 0.3, ease: 'power2.in' }, i - 0.3)
            .to(articles[i], { opacity: 1, duration: 0.35, ease: 'power1.inOut' }, i - 0.15)
            .fromTo(
              texts[i],
              { opacity: 0, y: 40 },
              { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
              i,
            )
            .addLabel(`chapter-${i}`, i + 0.2)
        })
      })
    },
    { scope: stage, dependencies: [reducedMotion], revertOnUpdate: true },
  )

  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  // Phones: which card is centred in the carousel.
  const onCarouselScroll = () => {
    const el = scroller.current
    if (!el || window.matchMedia('(min-width: 768px)').matches) return
    const card = el.querySelector<HTMLElement>('[data-chapter]')
    if (!card) return
    const index = Math.round(el.scrollLeft / (card.offsetWidth + 12))
    setActive(Math.min(chapters.length - 1, Math.max(0, index)))
  }
  const goToChapter = (index: number) => {
    const el = scroller.current
    const card = el?.querySelectorAll<HTMLElement>('[data-chapter]')[index]
    if (el && card)
      el.scrollTo({
        left: card.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft),
        behavior: 'smooth',
      })
  }

  return (
    <section id="journey" aria-labelledby="journey-title" className="pt-section">
      <Container className="grid gap-8 pb-16 lg:grid-cols-12 lg:pb-20">
        <div className="space-y-6 lg:col-span-6" data-reveal>
          <Eyebrow index={1}>The journey</Eyebrow>
          <Heading id="journey-title">
            Eight days, <em>four chapters.</em>
          </Heading>
        </div>
        <p
          className="max-w-md self-end text-lead text-ink-muted lg:col-span-5 lg:col-start-8"
          data-reveal
        >
          From a coastal launch pad to a quiet sea, every hour of the mission is planned so the only
          thing you have to do is look.
        </p>
      </Container>

      <div ref={stage} className="md:h-dvh md:py-6 md:motion-reduce:h-auto md:motion-reduce:py-0">
        <Container
          ref={scroller}
          onScroll={onCarouselScroll}
          className="flex snap-x snap-mandatory scroll-px-gutter [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain md:relative md:block md:h-full md:overflow-visible md:motion-reduce:h-auto md:motion-reduce:space-y-6 [&::-webkit-scrollbar]:hidden"
        >
          {chapters.map((chapter, i) => (
            <article
              key={chapter.id}
              data-chapter
              aria-labelledby={`chapter-${chapter.id}`}
              // The mask forces a real clipping layer, so rounded corners don't flicker while the photo
              // inside is transformed (a long-standing mobile Safari/Chrome compositing bug).
              className="relative isolate aspect-5/7 w-[86%] shrink-0 snap-start overflow-hidden rounded-[2rem] bg-abyss [mask-image:radial-gradient(white,black)] md:absolute md:inset-x-gutter md:inset-y-0 md:aspect-auto md:w-auto md:motion-reduce:relative md:motion-reduce:inset-auto md:motion-reduce:aspect-video"
            >
              <div className="grain absolute inset-0">
                <Photo
                  data-chapter-image
                  name={chapter.image}
                  width={1376}
                  height={768}
                  smallWidth={800}
                  // Cover-fit in a tall card on phones: rendered width ≈ card height × 16/9.
                  sizes="(max-width: 767px) 220vw, (min-width: 1440px) 1344px, 100vw"
                  alt=""
                  style={{ objectPosition: chapter.focus }}
                  loading={i === 0 ? 'eager' : 'lazy'}
                />
              </div>
              <div className="absolute inset-0 bg-linear-to-t from-void/90 via-void/30 to-void/10" />
              {/* Hairline edge so the card keeps its shape where the gradient meets the page. */}
              <div className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-line ring-inset" />

              <div
                data-chapter-text
                className="absolute inset-x-0 bottom-0 grid gap-4 p-6 md:gap-6 md:p-10 lg:grid-cols-12 lg:items-end lg:p-14"
              >
                <div className="space-y-4 lg:col-span-6">
                  <p className="font-mono text-eyebrow text-sun uppercase">
                    {String(i + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
                    <span className="text-ink-muted"> · {chapter.marker}</span>
                  </p>
                  <h3
                    id={`chapter-${chapter.id}`}
                    className="font-display text-display-lg md:text-display-xl"
                  >
                    {chapter.title}
                  </h3>
                </div>
                <div className="space-y-5 lg:col-span-5 lg:col-start-8">
                  <p className="max-w-md text-sm text-ink-muted md:text-lead">{chapter.copy}</p>
                  <p className="flex gap-6 font-mono text-[0.6875rem] tracking-[0.14em] text-ink uppercase">
                    {chapter.telemetry.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </p>
                </div>
              </div>
            </article>
          ))}

          {/* Chapter progress — decorative; the headings carry the structure. */}
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-gutter top-0 z-10 hidden grid-cols-4 gap-2 p-10 md:grid lg:px-14',
              'motion-reduce:hidden',
            )}
          >
            {chapters.map((chapter) => (
              <div key={chapter.id} className="space-y-2">
                <div className="h-px overflow-hidden bg-ink/20">
                  <div data-chapter-bar className="h-full bg-sun" />
                </div>
                <p className="hidden font-mono text-[0.625rem] tracking-[0.16em] text-ink-muted uppercase sm:block">
                  {chapter.title}
                </p>
              </div>
            ))}
          </div>
          {/* Lets the last card snap flush with the right gutter. */}
          <div aria-hidden="true" className="w-1 shrink-0 md:hidden" />
        </Container>
      </div>

      {/* Phones: chapter indicator for the swipe carousel. */}
      <Container className="mt-6 md:hidden">
        <div className="grid grid-cols-4 gap-2">
          {chapters.map((chapter, i) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => goToChapter(i)}
              aria-label={`Chapter ${i + 1}: ${chapter.title}`}
              aria-current={active === i ? 'step' : undefined}
              className="space-y-2 py-2 text-left"
            >
              <span className="block h-px overflow-hidden bg-ink/20">
                <span
                  className={cn(
                    'block h-full origin-left bg-sun transition-transform duration-500 ease-orbit',
                    i <= active ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
              <span
                className={cn(
                  'block font-mono text-[0.625rem] tracking-[0.16em] uppercase transition-colors',
                  active === i ? 'text-ink' : 'text-ink-faint',
                )}
              >
                {chapter.title}
              </span>
            </button>
          ))}
        </div>
      </Container>
    </section>
  )
}
