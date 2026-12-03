import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createControls, MAX_PITCH, simNow, type ControlsRef } from '@/components/globe/controls'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { cn } from '@/lib/cn'
import { ALTITUDE_KM, SPEED_KMH, stationState, untilNextSunrise } from '@/lib/orbit'
import { useInView } from '@/lib/useInView'
import { useReducedMotion } from '@/lib/useReducedMotion'

const GlobeScene = lazy(() => import('@/components/globe/GlobeScene'))

const WARPS = [
  { value: 1, label: 'Live' },
  { value: 60, label: '60×' },
  { value: 600, label: '600×' },
] as const

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function formatCoordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`
}

function formatCountdown(ms: number) {
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** Readouts sampled from the shared simulated clock a few times a second. */
function sample(ms: number) {
  return { ...stationState(ms), nextSunrise: untilNextSunrise(ms) }
}

function useTelemetry(controlsRef: ControlsRef, active: boolean) {
  const [telemetry, setTelemetry] = useState(() => sample(Date.now()))

  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => {
      setTelemetry(sample(simNow(controlsRef.current)))
    }, 250)
    return () => window.clearInterval(id)
  }, [controlsRef, active])

  return telemetry
}

export function LiveOrbit() {
  const section = useRef<HTMLElement>(null)
  const inView = useInView(section)
  // Start fetching the scene and its textures (~200 kB) three screens before it scrolls in,
  // so it's ready on arrival.
  // Rendering still only runs while it's actually in view.
  const near = useInView(section, '300% 0px')
  const reducedMotion = useReducedMotion()
  const controls = useRef(createControls())
  const [warp, setWarp] = useState(1)
  const [follow, setFollow] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])
  const telemetry = useTelemetry(controls, inView)
  const drag = useRef<{ x: number; y: number; t: number } | null>(null)

  // Mount the WebGL scene the first time the section approaches, then keep it.
  if (near && !mounted) setMounted(true)

  const setWarpValue = (value: number) => {
    setWarp(value)
    controls.current.warp = value
    // Back to Live means back to the real present, not wherever the warp left the station.
    if (value === 1) controls.current.offset = 0
  }
  const setFollowValue = (value: boolean) => {
    setFollow(value)
    controls.current.follow = value
  }

  // Mouse: drag in both axes. Touch: horizontal only — vertical swipes keep scrolling the page.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY, t: performance.now() }
    controls.current.dragging = true
    controls.current.yawVelocity = 0
    setFollowValue(false)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x
    const dy = event.clientY - drag.current.y
    const dt = Math.max(1, performance.now() - drag.current.t)
    controls.current.yaw -= dx * 0.006
    controls.current.yawVelocity = reducedMotion ? 0 : (-dx * 0.006 * 16) / dt
    if (event.pointerType === 'mouse') {
      controls.current.pitch = Math.max(
        -MAX_PITCH,
        Math.min(MAX_PITCH, controls.current.pitch + dy * 0.006),
      )
    }
    drag.current = { x: event.clientX, y: event.clientY, t: performance.now() }
  }
  const onPointerUp = () => {
    drag.current = null
    controls.current.dragging = false
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = 0.2
    const moves: Record<string, () => void> = {
      ArrowLeft: () => (controls.current.yaw -= step),
      ArrowRight: () => (controls.current.yaw += step),
      ArrowUp: () => (controls.current.pitch = Math.min(MAX_PITCH, controls.current.pitch + step)),
      ArrowDown: () =>
        (controls.current.pitch = Math.max(-MAX_PITCH, controls.current.pitch - step)),
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    setFollowValue(false)
    move()
  }

  const readouts: Array<[string, string]> = [
    ['Latitude', formatCoordinate(telemetry.latitude, 'N', 'S')],
    ['Longitude', formatCoordinate(telemetry.longitude, 'E', 'W')],
    ['Altitude', `${ALTITUDE_KM} km`],
    ['Velocity', `${SPEED_KMH.toLocaleString('en-US')} km/h`],
  ]

  return (
    <Section ref={section} id="live" aria-labelledby="live-title" className="overflow-hidden">
      <Container className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-5 lg:self-end" data-reveal>
          <Eyebrow index={3}>Live from orbit</Eyebrow>
          <Heading id="live-title">
            Where is Veyra <em>right now?</em>
          </Heading>
          <p className="max-w-md text-lead text-ink-muted">
            The station, the sun and the turning Earth — computed for this exact moment. Drag the
            globe, or speed up time to watch a day of sunrises pass in a minute.
          </p>
        </div>
        <div className="lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
          <div
            role="application"
            aria-roledescription="interactive globe"
            aria-label="Globe showing Veyra Station’s current orbit. Use arrow keys to rotate."
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
            className="relative mx-auto aspect-square w-full max-w-[44rem] cursor-grab touch-pan-y rounded-full select-none active:cursor-grabbing"
          >
            {/* Static stand-in until WebGL is ready (and if it never is). */}
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-[18%] rounded-full bg-abyss shadow-[0_0_80px_rgb(143_179_224/0.25),inset_-20px_-20px_60px_rgb(0_0_0/0.6)] transition-opacity duration-1000',
                ready && 'opacity-0',
              )}
            />
            {mounted && (
              <div
                className={cn(
                  'absolute inset-0 transition-opacity duration-[1600ms] ease-orbit',
                  ready ? 'opacity-100' : 'opacity-0',
                )}
              >
                <SceneBoundary fallback={null}>
                  <Suspense fallback={null}>
                    <GlobeScene
                      controlsRef={controls}
                      active={inView}
                      reducedMotion={reducedMotion}
                      onReady={handleReady}
                    />
                  </Suspense>
                </SceneBoundary>
              </div>
            )}
          </div>
          <p className="mt-4 text-center font-mono text-[0.625rem] tracking-[0.16em] text-ink-faint uppercase">
            Drag to rotate · Simulated orbit, real sun
          </p>
        </div>
        <div className="space-y-8 lg:col-span-5 lg:self-start">
          <div className="rounded-3xl border border-line bg-surface/40 p-6">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-eyebrow uppercase">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  telemetry.sunlit ? 'bg-sun shadow-[0_0_12px] shadow-sun' : 'bg-atmosphere',
                )}
              />
              <span className={telemetry.sunlit ? 'text-sun' : 'text-atmosphere'}>
                {telemetry.sunlit ? 'In sunlight' : 'In Earth’s shadow'}
              </span>
              {!telemetry.sunlit && (
                <span className="w-full pl-5 text-ink-muted sm:w-auto sm:pl-0">
                  <span className="hidden sm:inline">· </span>Sunrise in{' '}
                  {formatCountdown(telemetry.nextSunrise)}
                </span>
              )}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
              {readouts.map(([label, value]) => (
                <div key={label}>
                  <dt className="font-mono text-[0.625rem] tracking-[0.16em] text-ink-faint uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1 font-mono text-sm tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Time speed"
              className="inline-flex rounded-full border border-line-strong p-1"
            >
              {WARPS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={warp === option.value}
                  disabled={reducedMotion && option.value !== 1}
                  onClick={() => setWarpValue(option.value)}
                  className={cn(
                    'rounded-full px-4 py-2 font-mono text-[0.6875rem] tracking-[0.12em] uppercase transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-40',
                    warp === option.value ? 'bg-ink text-void' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={follow}
              onClick={() => setFollowValue(!follow)}
              className={cn(
                'h-10 rounded-full border px-5 font-mono text-[0.6875rem] tracking-[0.12em] uppercase transition-colors duration-300',
                follow ? 'border-sun text-sun' : 'border-line-strong text-ink-muted hover:text-ink',
              )}
            >
              Follow station
            </button>
          </div>
        </div>
      </Container>
    </Section>
  )
}
