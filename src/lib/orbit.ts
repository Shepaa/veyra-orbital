/*
 * Just enough orbital mechanics for a believable live tracker — no external ephemeris.
 *
 * Frames: equatorial inertial (x → vernal equinox, z → north pole), mapped to three.js as
 * (x, z, -y) so +Y is north. Earth radius = 1 scene unit.
 */

const DEG = Math.PI / 180
const J2000 = Date.UTC(2000, 0, 1, 12)
const DAY_MS = 86_400_000

export const EARTH_RADIUS_KM = 6371
export const ALTITUDE_KM = 408
export const ORBIT_RADIUS = (EARTH_RADIUS_KM + ALTITUDE_KM) / EARTH_RADIUS_KM
export const INCLINATION = 51.6 * DEG
export const PERIOD_MS = 92.68 * 60_000
export const SPEED_KMH = 27_600
const RAAN = 128 * DEG // fixed for the demo; real orbits precess ~5°/day
const EPOCH = Date.UTC(2026, 0, 1)

export type Vec3 = [number, number, number]

function toScene([x, y, z]: Vec3): Vec3 {
  return [x, z, -y]
}

function daysSinceJ2000(ms: number) {
  return (ms - J2000) / DAY_MS
}

/** Greenwich mean sidereal time — how far the Earth has turned relative to the stars (radians). */
export function gmst(ms: number) {
  const d = daysSinceJ2000(ms)
  return ((((280.46061837 + 360.98564736629 * d) % 360) + 360) % 360) * DEG
}

/** Unit vector to the sun (low-precision solar ephemeris, good to ~0.01°). */
export function sunDirection(ms: number): Vec3 {
  const n = daysSinceJ2000(ms)
  const L = (280.46 + 0.9856474 * n) * DEG
  const g = (357.528 + 0.9856003 * n) * DEG
  const lambda = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG
  const epsilon = 23.439 * DEG
  return toScene([
    Math.cos(lambda),
    Math.cos(epsilon) * Math.sin(lambda),
    Math.sin(epsilon) * Math.sin(lambda),
  ])
}

/** Argument of latitude u (radians) → position on the circular orbit, inertial frame. */
function orbitPoint(u: number): Vec3 {
  const cosO = Math.cos(RAAN)
  const sinO = Math.sin(RAAN)
  const cosI = Math.cos(INCLINATION)
  const sinI = Math.sin(INCLINATION)
  const cosU = Math.cos(u)
  const sinU = Math.sin(u)
  return [
    ORBIT_RADIUS * (cosO * cosU - sinO * sinU * cosI),
    ORBIT_RADIUS * (sinO * cosU + cosO * sinU * cosI),
    ORBIT_RADIUS * sinU * sinI,
  ]
}

function argumentOfLatitude(ms: number) {
  return (((ms - EPOCH) / PERIOD_MS) % 1) * 2 * Math.PI
}

/** The full orbit as a closed polyline in scene space, plus each point's phase (0..1). */
export function orbitPath(segments = 256) {
  const points: Vec3[] = []
  for (let i = 0; i <= segments; i++) points.push(toScene(orbitPoint((i / segments) * 2 * Math.PI)))
  return points
}

function isSunlit(position: Vec3, sun: Vec3) {
  const along = position[0] * sun[0] + position[1] * sun[1] + position[2] * sun[2]
  if (along > 0) return true
  // Cylindrical shadow: lit if the perpendicular distance from the sun–Earth line exceeds 1 radius.
  const r2 = position[0] ** 2 + position[1] ** 2 + position[2] ** 2
  return r2 - along * along > 1
}

export type StationState = {
  /** Scene-space position. */
  position: Vec3
  /** Orbit phase 0..1 (for the trail). */
  phase: number
  latitude: number
  longitude: number
  sunlit: boolean
}

export function stationState(ms: number): StationState {
  const u = argumentOfLatitude(ms)
  const inertial = orbitPoint(u)
  const position = toScene(inertial)
  const latitude = Math.asin(inertial[2] / ORBIT_RADIUS) / DEG
  const raw = Math.atan2(inertial[1], inertial[0]) - gmst(ms)
  const longitude = ((((raw / DEG + 180) % 360) + 360) % 360) - 180
  return {
    position,
    phase: u / (2 * Math.PI),
    latitude,
    longitude,
    sunlit: isSunlit(position, sunDirection(ms)),
  }
}

/** Milliseconds until the station next crosses from Earth's shadow into sunlight. */
export function untilNextSunrise(ms: number) {
  const step = 15_000
  let lit = stationState(ms).sunlit
  for (let t = step; t <= PERIOD_MS + step; t += step) {
    const now = stationState(ms + t).sunlit
    if (now && !lit) return t
    lit = now
  }
  return 0
}
