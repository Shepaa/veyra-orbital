import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import { MathUtils } from 'three'
import { Earth } from './Earth'
import { Starfield } from './Starfield'

const LOOK_AT = [0, 0, 0] as const

/** Gentle parallax: the camera leans a little toward the pointer. */
function PointerParallax() {
  useFrame(({ camera, pointer }) => {
    camera.position.x = MathUtils.lerp(camera.position.x, pointer.x * 0.18, 0.025)
    camera.position.y = MathUtils.lerp(camera.position.y, pointer.y * 0.1, 0.025)
    camera.lookAt(...LOOK_AT)
  })
  return null
}

function Stars() {
  const compact = useThree((state) => state.size.width < 768)
  return <Starfield count={compact ? 1200 : 2400} />
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

type EarthSceneProps = {
  /** False under prefers-reduced-motion: a single still frame, no render loop. */
  animate: boolean
  /** False while scrolled out of view — stop rendering entirely. */
  active: boolean
  onReady: () => void
}

export default function EarthScene({ animate, active, onReady }: EarthSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 32, near: 0.1, far: 200 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={!active ? 'never' : animate ? 'always' : 'demand'}
    >
      <Suspense fallback={null}>
        <Earth animate={animate} />
        <Stars />
        <Ready onReady={onReady} />
      </Suspense>
      {animate && <PointerParallax />}
    </Canvas>
  )
}
