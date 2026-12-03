import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { MathUtils, Vector3, type Group } from 'three'
import { gmst, stationState, sunDirection } from '@/lib/orbit'
import { Planet } from '@/components/earth/Planet'
import { Starfield } from '@/components/earth/Starfield'
import { MAX_PITCH, simNow, type ControlsRef } from './controls'
import { OrbitTrail } from './OrbitTrail'
import { StationMarker } from './StationMarker'

const CAMERA_DISTANCE = 4.7
// Follow from slightly behind and above, so the orbit reads as an arc rather than edge-on.
const FOLLOW_OFFSET = { yaw: 0.35, pitch: 0.25 }
// Follow looks between the station and the sun, not straight at the station: when the station is
// in Earth's shadow the view would otherwise be a dark disc. Now it sits near the terminator with
// the day side beside it.
const SUN_BIAS = 0.55
const MAX_FRAME_DELTA = 0.1 // s — don't jump the simulation after a hidden tab

// One scene per page: the sun vector is owned here and updated in place every frame.
const SUN = new Vector3(...sunDirection(Date.now()))

/** Advances the simulated clock, turns the Earth, moves the sun and steers the camera. */
function Simulation({ controlsRef, spinRef }: SimulationProps) {
  // The first frame jumps straight to the follow view; easing from the default angle would open
  // on whatever side of the planet that happens to face.
  const placed = useRef(false)
  useFrame(({ camera }, rawDelta) => {
    const controls = controlsRef.current
    const delta = Math.min(rawDelta, MAX_FRAME_DELTA)
    // Warp adds the extra (warp − 1)× of each frame on top of the real clock.
    controls.offset += delta * 1000 * (controls.warp - 1)
    controls.simTime = simNow(controls)

    SUN.set(...sunDirection(controls.simTime))
    if (spinRef.current) spinRef.current.rotation.y = gmst(controls.simTime)

    if (controls.follow && !controls.dragging) {
      // Ease the view round to the station, leaning toward the sunlit side.
      const [sx, sy, sz] = stationState(controls.simTime).position
      const r = Math.hypot(sx, sy, sz)
      const x = sx / r + SUN.x * SUN_BIAS
      const y = sy / r + SUN.y * SUN_BIAS
      const z = sz / r + SUN.z * SUN_BIAS
      const targetYaw = Math.atan2(x, z) + FOLLOW_OFFSET.yaw
      const targetPitch = MathUtils.clamp(
        Math.asin(y / Math.hypot(x, y, z)) + FOLLOW_OFFSET.pitch,
        -MAX_PITCH,
        MAX_PITCH,
      )
      const dYaw = Math.atan2(
        Math.sin(targetYaw - controls.yaw),
        Math.cos(targetYaw - controls.yaw),
      )
      const ease = placed.current ? Math.min(1, delta * 2.5) : 1
      controls.yaw += dYaw * ease
      controls.pitch += (targetPitch - controls.pitch) * ease
    } else if (!controls.dragging) {
      controls.yaw += controls.yawVelocity
      controls.yawVelocity *= 0.94
    }

    placed.current = true
    camera.position.set(
      CAMERA_DISTANCE * Math.cos(controls.pitch) * Math.sin(controls.yaw),
      CAMERA_DISTANCE * Math.sin(controls.pitch),
      CAMERA_DISTANCE * Math.cos(controls.pitch) * Math.cos(controls.yaw),
    )
    camera.lookAt(0, 0, 0)
  })
  return null
}

type SimulationProps = {
  controlsRef: ControlsRef
  spinRef: React.RefObject<Group | null>
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

type GlobeSceneProps = {
  controlsRef: ControlsRef
  /** Render loop runs only while visible. */
  active: boolean
  reducedMotion: boolean
  onReady: () => void
}

export default function GlobeScene({
  controlsRef,
  active,
  reducedMotion,
  onReady,
}: GlobeSceneProps) {
  const spin = useRef<Group>(null)

  return (
    <Canvas
      camera={{ position: [0, 0, CAMERA_DISTANCE], fov: 32, near: 0.1, far: 200 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={active ? 'always' : 'never'}
    >
      <Suspense fallback={null}>
        <Planet sunDir={SUN} animate={!reducedMotion} spinRef={spin} segments={96} />
        <OrbitTrail controlsRef={controlsRef} />
        <StationMarker controlsRef={controlsRef} pulse={!reducedMotion} />
        <Starfield count={1600} />
        <Ready onReady={onReady} />
      </Suspense>
      <Simulation controlsRef={controlsRef} spinRef={spin} />
    </Canvas>
  )
}
