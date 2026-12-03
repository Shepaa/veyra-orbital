import { useMemo } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three'

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aBrightness;
  varying float vBrightness;

  void main() {
    vBrightness = aBrightness;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (60.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  varying float vBrightness;

  void main() {
    // Soft round point instead of a hard square.
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.0, d) * vBrightness;
    gl_FragColor = vec4(vec3(0.93, 0.92, 0.9), alpha);
  }
`

// Deterministic PRNG so the sky is identical on every visit (and in screenshots).
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Static star shell around the scene — a few thousand points, one draw call. */
export function Starfield({ count = 2400, radius = 60 }: { count?: number; radius?: number }) {
  const geometry = useMemo(() => {
    const random = mulberry32(2031)
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const brightness = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      // Uniform direction on a sphere.
      const u = random() * 2 - 1
      const theta = random() * Math.PI * 2
      const r = Math.sqrt(1 - u * u)
      const distance = radius * (0.8 + random() * 0.4)
      positions.set(
        [r * Math.cos(theta) * distance, u * distance, r * Math.sin(theta) * distance],
        i * 3,
      )
      // Most stars faint, a few bright.
      const magnitude = random() ** 3
      sizes[i] = 1 + magnitude * 3
      brightness[i] = 0.25 + magnitude * 0.75
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(positions, 3))
    g.setAttribute('aSize', new BufferAttribute(sizes, 1))
    g.setAttribute('aBrightness', new BufferAttribute(brightness, 1))
    return g
  }, [count, radius])

  return (
    <points geometry={geometry}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  )
}
