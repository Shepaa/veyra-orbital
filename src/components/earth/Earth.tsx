import { useFrame, useThree } from '@react-three/fiber'
import { use, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, Vector3, type Group, type ShaderMaterial } from 'three'
import { loadTexture } from './textures'
import { atmosphereFragment, atmosphereVertex, earthFragment, earthVertex } from './shaders'

/** Sun sits up-right and slightly behind the planet, so the limb catches a sunrise. */
const SUN_DIR = new Vector3(1, 0.42, -0.55).normalize()
const ATMOSPHERE_SCALE = 1.06
// -dot(N, V) at the planet's limb on a shell of that radius: sqrt(1 - 1 / scale²).
const ATMOSPHERE_THICKNESS = Math.sqrt(1 - 1 / ATMOSPHERE_SCALE ** 2)

const AXIAL_TILT = 0.41 // 23.4°
const SPIN_SPEED = 0.012 // rad/s — calm, barely perceptible
const CLOUD_DRIFT = 0.0006
const INTRO_SECONDS = 3.2

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

function useTextureSet() {
  const { size, viewport } = useThree()
  // Only pay for 4k textures where the extra detail is actually visible.
  const res = size.width * viewport.dpr > 1800 ? '4k' : '2k'
  return {
    day: use(loadTexture(`/textures/earth-day-${res}.webp`, 'color')),
    night: use(loadTexture(`/textures/earth-night-${res}.webp`, 'color')),
    packed: use(loadTexture('/textures/earth-clouds-2k.webp', 'data')),
  }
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

export function Earth({ animate }: { animate: boolean }) {
  const { day, night, packed } = useTextureSet()
  const framing = useFraming()
  const group = useRef<Group>(null)
  const planet = useRef<Group>(null)
  const earthMaterial = useRef<ShaderMaterial>(null)

  const earthUniforms = useMemo(
    () => ({
      uDay: { value: day },
      uNight: { value: night },
      uPacked: { value: packed },
      uSunDir: { value: SUN_DIR },
      uCloudShift: { value: 0 },
    }),
    [day, night, packed],
  )
  const atmosphereUniforms = useMemo(
    () => ({ uSunDir: { value: SUN_DIR }, uThickness: { value: ATMOSPHERE_THICKNESS } }),
    [],
  )

  useFrame(({ clock }, delta) => {
    if (!animate || !planet.current || !group.current || !earthMaterial.current) return
    planet.current.rotation.y += SPIN_SPEED * delta
    earthMaterial.current.uniforms.uCloudShift.value += CLOUD_DRIFT * delta

    // Intro: the planet rises into frame once.
    const t = Math.min(clock.elapsedTime / INTRO_SECONDS, 1)
    group.current.position.y = framing.position[1] - (1 - easeOutCubic(t)) * 0.5
  })

  return (
    <group ref={group} position={framing.position} scale={framing.scale}>
      {/*
        Lean the north pole away from the camera so the horizon shows the tropics (ocean, cloud
        bands) rather than polar ice, then add the axial tilt on top.
      */}
      <group rotation={[-1.05, 0, -AXIAL_TILT]}>
        <group ref={planet} rotation={[0, -1.9, 0]}>
          <mesh>
            <sphereGeometry args={[1, 128, 128]} />
            <shaderMaterial
              ref={earthMaterial}
              vertexShader={earthVertex}
              fragmentShader={earthFragment}
              uniforms={earthUniforms}
            />
          </mesh>
        </group>
      </group>
      <mesh scale={ATMOSPHERE_SCALE}>
        <sphereGeometry args={[1, 96, 96]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmosphereUniforms}
          side={BackSide}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
