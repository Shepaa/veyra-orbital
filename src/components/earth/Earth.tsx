import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3, type Group } from 'three'
import { Planet } from './Planet'

/** Sun sits up-right and slightly behind the planet, so the limb catches a sunrise. */
const SUN_DIR = new Vector3(1, 0.42, -0.55).normalize()
const AXIAL_TILT = 0.41 // 23.4°
const INITIAL_SPIN = -1.9
// The sun is fixed for the composition, so a continuous spin would carry the sunrise out of frame
// within a couple of minutes (night side + red terminator rim). Sway gently around it instead.
const SWAY = 0.09 // rad
const SWAY_PERIOD = 140 // s
const INTRO_SECONDS = 3.2

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

/**
 * Horizon framing: a large planet below the fold, so the hero reads as the view from orbit
 * rather than a globe on a page. Portrait screens get a bigger, lower planet.
 */
function useFraming() {
  const aspect = useThree((state) => state.size.width / state.size.height)
  return aspect < 1
    ? { scale: 2.1, position: [0.5, -2.95, 0] as const }
    : { scale: 3.4, position: [1.2, -3.85, 0] as const }
}

/** The hero planet: framed as a horizon, slowly turning, rising into frame once. */
export function Earth({ animate }: { animate: boolean }) {
  const framing = useFraming()
  // Phones: a 64-segment sphere is indistinguishable at that size and cheaper to set up.
  const compact = useThree((state) => state.size.width < 768)
  const group = useRef<Group>(null)
  const spin = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (!animate || !spin.current || !group.current) return
    spin.current.rotation.y =
      INITIAL_SPIN + SWAY * Math.sin((clock.elapsedTime / SWAY_PERIOD) * Math.PI * 2)
    const t = Math.min(clock.elapsedTime / INTRO_SECONDS, 1)
    group.current.position.y = framing.position[1] - (1 - easeOutCubic(t)) * 0.5
  })

  return (
    <group ref={group} position={framing.position} scale={framing.scale}>
      {/*
        Lean the north pole away from the camera so the horizon shows the tropics (ocean, cloud
        bands) rather than polar ice, then add the axial tilt on top.
      */}
      <Planet
        sunDir={SUN_DIR}
        animate={animate}
        tilt={[-1.05, 0, -AXIAL_TILT]}
        spinRef={spin}
        initialSpin={INITIAL_SPIN}
        segments={compact ? 64 : 128}
      />
    </group>
  )
}
