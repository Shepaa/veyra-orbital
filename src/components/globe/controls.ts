/** Mutable view state shared between DOM input handlers and the render loop (no re-renders). */
export type GlobeControls = {
  yaw: number
  pitch: number
  /** Angular velocity from the last drag, decays to give the globe inertia. */
  yawVelocity: number
  dragging: boolean
  follow: boolean
  /** Simulated clock (ms since epoch), refreshed each frame from simNow(). */
  simTime: number
  /**
   * How far the simulation runs ahead of the wall clock (ms). Only time warp grows it, so at
   * 1× the globe is always "now" — even after frames were paused off-screen or in a hidden tab.
   */
  offset: number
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
    offset: 0,
    warp: 1,
  }
}

/** The simulated moment: real time plus whatever time warp has added. */
export function simNow(controls: GlobeControls) {
  return Date.now() + controls.offset
}
