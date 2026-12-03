/** Mutable view state shared between DOM input handlers and the render loop (no re-renders). */
export type GlobeControls = {
  yaw: number
  pitch: number
  /** Angular velocity from the last drag, decays to give the globe inertia. */
  yawVelocity: number
  dragging: boolean
  follow: boolean
  /** Simulated clock (ms since epoch) and its speed multiplier. */
  simTime: number
  warp: number
}

export type ControlsRef = { readonly current: GlobeControls }

export const MAX_PITCH = 1.1

export function createControls(): GlobeControls {
  return {
    yaw: 0.6,
    pitch: 0.35,
    yawVelocity: 0,
    dragging: false,
    follow: true,
    simTime: Date.now(),
    warp: 1,
  }
}
