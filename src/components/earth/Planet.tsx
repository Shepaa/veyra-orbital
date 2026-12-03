import { useFrame, useThree } from '@react-three/fiber'
import { use, useMemo, useRef, type RefObject } from 'react'
import {
  AddEquation,
  BackSide,
  CustomBlending,
  OneFactor,
  ZeroFactor,
  type Group,
  type ShaderMaterial,
  type Vector3,
} from 'three'
import { loadTexture } from './textures'
import { atmosphereFragment, atmosphereVertex, earthFragment, earthVertex } from './shaders'

const ATMOSPHERE_SCALE = 1.06
// -dot(N, V) at the planet's limb on a shell of that radius: sqrt(1 - 1 / scale²).
const ATMOSPHERE_THICKNESS = Math.sqrt(1 - 1 / ATMOSPHERE_SCALE ** 2)
const CLOUD_DRIFT = 0.0006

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

type PlanetProps = {
  /** World-space direction to the sun. May be mutated by the parent each frame. */
  sunDir: Vector3
  animate: boolean
  /** Orientation of the spin axis (radians). */
  tilt?: [number, number, number]
  /** The group that spins about the planet's axis — rotate `.rotation.y` to turn the Earth. */
  spinRef?: RefObject<Group | null>
  initialSpin?: number
  segments?: number
}

/** Unit-radius Earth with day/night shading, clouds and an atmosphere halo. Shared by both scenes. */
export function Planet({
  sunDir,
  animate,
  tilt = [0, 0, 0],
  spinRef,
  initialSpin = 0,
  segments = 128,
}: PlanetProps) {
  const { day, night, packed } = useTextureSet()
  const material = useRef<ShaderMaterial>(null)

  const earthUniforms = useMemo(
    () => ({
      uDay: { value: day },
      uNight: { value: night },
      uPacked: { value: packed },
      uSunDir: { value: sunDir },
      uCloudShift: { value: 0 },
    }),
    [day, night, packed, sunDir],
  )
  const atmosphereUniforms = useMemo(
    () => ({ uSunDir: { value: sunDir }, uThickness: { value: ATMOSPHERE_THICKNESS } }),
    [sunDir],
  )

  useFrame((_, delta) => {
    if (animate && material.current)
      material.current.uniforms.uCloudShift.value += CLOUD_DRIFT * delta
  })

  return (
    <>
      <group rotation={tilt}>
        <group ref={spinRef} rotation={[0, initialSpin, 0]}>
          <mesh>
            <sphereGeometry args={[1, segments, segments]} />
            <shaderMaterial
              ref={material}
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
          // Add light to the colour channels but leave alpha untouched: plain additive blending
          // also accumulates alpha, turning the halo's dark fringe into opaque black on a
          // transparent canvas.
          blending={CustomBlending}
          blendEquation={AddEquation}
          blendSrc={OneFactor}
          blendDst={OneFactor}
          blendSrcAlpha={ZeroFactor}
          blendDstAlpha={OneFactor}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  )
}
