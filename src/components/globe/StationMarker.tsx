import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Group,
  type ShaderMaterial,
} from 'three'
import { stationState } from '@/lib/orbit'
import type { ControlsRef } from './controls'

const vertex = /* glsl */ `
  uniform float uSize;
  uniform float uPixelRatio;
  void main() {
    gl_PointSize = uSize * uPixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform float uRing;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    // Either a soft glowing dot, or a thin ring (for the pulse).
    float dot = smoothstep(1.0, 0.0, d);
    float ring = smoothstep(0.08, 0.0, abs(d - 0.85));
    float shape = mix(pow(dot, 2.5), ring, uRing);
    gl_FragColor = vec4(uColor, shape * uAlpha);
  }
`

/** Constant screen-size glow + expanding pulse ring at the station's position. */
export function StationMarker({
  controlsRef,
  pulse,
}: {
  controlsRef: ControlsRef
  pulse: boolean
}) {
  const group = useRef<Group>(null)
  const ring = useRef<ShaderMaterial>(null)
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0]), 3))
    return g
  }, [])
  const pixelRatio = Math.min(window.devicePixelRatio, 2)

  useFrame(({ clock }) => {
    if (!group.current) return
    group.current.position.set(...stationState(controlsRef.current.simTime).position)
    if (ring.current && pulse) {
      const t = (clock.elapsedTime % 2.4) / 2.4
      ring.current.uniforms.uSize.value = 14 + t * 46
      ring.current.uniforms.uAlpha.value = (1 - t) * 0.7
    }
  })

  return (
    <group ref={group}>
      <points geometry={geometry}>
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={fragment}
          uniforms={{
            uSize: { value: 26 },
            uPixelRatio: { value: pixelRatio },
            uColor: { value: [1, 0.86, 0.66] },
            uAlpha: { value: 1 },
            uRing: { value: 0 },
          }}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
      {pulse && (
        <points geometry={geometry}>
          <shaderMaterial
            ref={ring}
            vertexShader={vertex}
            fragmentShader={fragment}
            uniforms={{
              uSize: { value: 14 },
              uPixelRatio: { value: pixelRatio },
              uColor: { value: [0.91, 0.78, 0.61] },
              uAlpha: { value: 0.7 },
              uRing: { value: 1 },
            }}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </points>
      )}
    </group>
  )
}
