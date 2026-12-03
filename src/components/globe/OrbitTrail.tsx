import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Line, ShaderMaterial } from 'three'
import { orbitPath } from '@/lib/orbit'
import type { ControlsRef } from './controls'
import { stationState } from '@/lib/orbit'

const vertex = /* glsl */ `
  attribute float aPhase;
  varying float vPhase;
  void main() {
    vPhase = aPhase;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = /* glsl */ `
  uniform float uPhase;
  varying float vPhase;
  void main() {
    // Bright just behind the station, fading over half an orbit; the path ahead stays faint.
    float behind = fract(uPhase - vPhase);
    float trail = behind < 0.5 ? pow(1.0 - behind / 0.5, 2.0) : 0.0;
    float alpha = 0.14 + trail * 0.86;
    gl_FragColor = vec4(vec3(0.91, 0.78, 0.61), alpha);
  }
`

/** The orbit as one line, its shader painting a comet-like trail behind the station. */
export function OrbitTrail({ controlsRef }: { controlsRef: ControlsRef }) {
  const ref = useRef<Line<BufferGeometry, ShaderMaterial>>(null)
  const line = useMemo(() => {
    const points = orbitPath(512)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3))
    geometry.setAttribute(
      'aPhase',
      new BufferAttribute(new Float32Array(points.map((_, i) => i / (points.length - 1))), 1),
    )
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { uPhase: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    return new Line(geometry, material)
  }, [])

  useFrame(() => {
    if (!ref.current) return
    ref.current.material.uniforms.uPhase.value = stationState(controlsRef.current.simTime).phase
  })

  return <primitive ref={ref} object={line} />
}
