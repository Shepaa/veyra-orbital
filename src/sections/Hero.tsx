import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { FIRST_LAUNCH_AT } from '@shared/catalog'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { cn } from '@/lib/cn'
import { useCountdown } from '@/lib/useCountdown'
import { useInView } from '@/lib/useInView'
import { useReducedMotion } from '@/lib/useReducedMotion'

// three.js is ~200 kB gzipped — keep it out of the initial bundle so text paints first.
const EarthScene = lazy(() => import('@/components/earth/EarthScene'))

/** If WebGL is unavailable or the scene throws, the poster simply stays. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** CSS horizon shown instantly, and as the fallback when 3D can't run. */
function HorizonPoster({ hidden }: { hidden: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 overflow-hidden transition-opacity duration-[2400ms] ease-orbit',
        hidden && 'opacity-0',
      )}
    >
      {/* Roughly where the WebGL limb lands, so the swap is a crossfade, not a jump. */}
      <div className="absolute top-[68vh] left-[18vw] aspect-square w-[240vw] rounded-full bg-abyss shadow-[0_-2px_60px_rgb(143_179_224/0.35),inset_0_8px_40px_rgb(143_179_224/0.2)] md:top-[58vh] md:left-[22vw] md:w-[150vw]" />
    </div>
  )
}

function Line({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <span className="block animate-rise" style={{ animationDelay: `${delay}ms` }}>
        {children}
      </span>
    </span>
  )
}

const launchDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(FIRST_LAUNCH_AT))

function Countdown() {
  const { days, hours, minutes, done } = useCountdown(FIRST_LAUNCH_AT)
  if (done) return <span>Lifted off</span>
  return (
    <span className="tabular-nums">
      T–{days}d {String(hours).padStart(2, '0')}h {String(minutes).padStart(2, '0')}m
    </span>
  )
}

export function Hero() {
  const reducedMotion = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const inView = useInView(section, '0px')
  const [sceneReady, setSceneReady] = useState(false)
  const [loadScene, setLoadScene] = useState(false)

  // Fetch three.js only once the page has settled: the headline and CSS horizon paint first,
  // and the ~250 kB 3D chunk doesn't compete with them for the main thread.
  useEffect(() => {
    const start = () => setLoadScene(true)
    // Safari < 18 has no requestIdleCallback — fall back to a short timeout.
    const idle = (cb: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(cb, { timeout: 2500 })
        : setTimeout(cb, 1200)
    if (document.readyState === 'complete') {
      idle(start)
      return
    }
    const onLoad = () => idle(start)
    window.addEventListener('load', onLoad, { once: true })
    return () => window.removeEventListener('load', onLoad)
  }, [])
  const handleReady = useCallback(() => setSceneReady(true), [])

  return (
    <section
      ref={section}
      id="top"
      className="relative isolate flex min-h-dvh flex-col overflow-hidden"
    >
      <div className="absolute inset-0 -z-10">
        <HorizonPoster hidden={sceneReady} />
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-[2400ms] ease-orbit',
            sceneReady ? 'opacity-100' : 'opacity-0',
          )}
        >
          {loadScene && (
            <SceneBoundary>
              <Suspense fallback={null}>
                <EarthScene animate={!reducedMotion} active={inView} onReady={handleReady} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        {/* Keeps the headline legible over the brightest part of the limb. */}
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgb(5_6_10/0.85),transparent_60%)]" />
        {/* …and the telemetry row over the planet. */}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-void via-void/70 to-transparent" />
      </div>

      <Container className="flex flex-1 flex-col justify-center pt-28 pb-40 md:pt-32 md:pb-48">
        <p className="mb-8 animate-fade font-mono text-eyebrow text-ink-muted uppercase [animation-delay:100ms]">
          <span className="text-sun">First departures</span> · {launchDate}
        </p>

        <h1 className="max-w-[11ch] font-display text-display-2xl [&_em]:text-sun [&_em]:italic">
          <Line delay={80}>A week above</Line>
          <Line delay={200}>
            <em>the world.</em>
          </Line>
        </h1>

        <p className="mt-8 max-w-md animate-fade text-lead text-ink-muted [animation-delay:500ms]">
          Seven nights aboard a private station, 400 kilometres up. Sixteen sunrises a day — and
          nothing between you and the Earth but glass.
        </p>

        <div className="mt-10 flex animate-fade flex-wrap gap-3 [animation-delay:650ms]">
          <ButtonLink href="/reserve" arrow>
            Reserve a seat
          </ButtonLink>
          <ButtonLink href="#journey" variant="ghost">
            The journey
          </ButtonLink>
        </div>
      </Container>

      <Container className="absolute inset-x-0 bottom-0 animate-fade pb-8 [animation-delay:900ms]">
        <dl className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-t border-line pt-5 font-mono text-[0.6875rem] tracking-[0.14em] text-ink-muted uppercase">
          <div className="flex gap-3">
            <dt className="text-ink-faint">Mission VO-001</dt>
            <dd className="text-ink">
              <Countdown />
            </dd>
          </div>
          <div className="hidden gap-3 sm:flex">
            <dt className="text-ink-faint">Altitude</dt>
            <dd>408 km</dd>
          </div>
          <div className="hidden gap-3 lg:flex">
            <dt className="text-ink-faint">Velocity</dt>
            <dd>27,600 km/h</dd>
          </div>
          <div className="hidden gap-3 sm:flex">
            <dt className="text-ink-faint">One orbit</dt>
            <dd>92 min</dd>
          </div>
        </dl>
      </Container>
    </section>
  )
}
