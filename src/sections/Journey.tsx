import { useRef } from 'react'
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
    telemetry: ['T+00:08:30', 'Main engine cut-off'],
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
      const articles = gsap.utils.toArray<HTMLElement>('[data-chapter]')
      const images = gsap.utils.toArray<HTMLElement>('[data-chapter-image]')
      const texts = gsap.utils.toArray<HTMLElement>('[data-chapter-text]')
      const bars = gsap.utils.toArray<HTMLElement>('[data-chapter-bar]')

      gsap.set(articles.slice(1), { autoAlpha: 0 })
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
          .to(texts[i - 1], { autoAlpha: 0, y: -40, duration: 0.3, ease: 'power2.in' }, i - 0.3)
          .to(articles[i], { autoAlpha: 1, duration: 0.35, ease: 'power1.inOut' }, i - 0.15)
          .fromTo(
            texts[i],
            { autoAlpha: 0, y: 40 },
            { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' },
            i,
          )
          .addLabel(`chapter-${i}`, i + 0.2)
      })
    },
    { scope: stage, dependencies: [reducedMotion], revertOnUpdate: true },
  )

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

      <div ref={stage} className="h-dvh py-6 motion-reduce:h-auto motion-reduce:py-0">
        <Container className="relative h-full motion-reduce:h-auto motion-reduce:space-y-6">
          {chapters.map((chapter, i) => (
            <article
              key={chapter.id}
              data-chapter
              aria-labelledby={`chapter-${chapter.id}`}
              className="absolute inset-x-gutter inset-y-0 overflow-hidden rounded-[2rem] bg-abyss motion-reduce:relative motion-reduce:inset-auto motion-reduce:aspect-4/5 sm:motion-reduce:aspect-video"
            >
              <div className="grain absolute inset-0">
                <Photo
                  data-chapter-image
                  name={chapter.image}
                  width={1376}
                  height={768}
                  smallWidth={800}
                  // Cover-fit in a tall frame on phones: rendered width ≈ frame height × 16/9.
                  sizes="(orientation: portrait) 180vh, (min-width: 1440px) 1344px, 100vw"
                  alt=""
                  style={{ objectPosition: chapter.focus }}
                  loading={i === 0 ? 'eager' : 'lazy'}
                />
              </div>
              <div className="absolute inset-0 bg-linear-to-t from-void/90 via-void/30 to-void/10" />

              <div
                data-chapter-text
                className="absolute inset-x-0 bottom-0 grid gap-6 p-6 sm:p-10 lg:grid-cols-12 lg:items-end lg:p-14"
              >
                <div className="space-y-4 lg:col-span-6">
                  <p className="font-mono text-eyebrow text-sun uppercase">
                    {String(i + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
                    <span className="text-ink-muted"> · {chapter.marker}</span>
                  </p>
                  <h3 id={`chapter-${chapter.id}`} className="font-display text-display-xl">
                    {chapter.title}
                  </h3>
                </div>
                <div className="space-y-5 lg:col-span-5 lg:col-start-8">
                  <p className="max-w-md text-ink-muted sm:text-lead">{chapter.copy}</p>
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
              'pointer-events-none absolute inset-x-gutter top-0 z-10 grid grid-cols-4 gap-2 p-6 sm:p-10 lg:px-14',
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
        </Container>
      </div>
    </section>
  )
}
