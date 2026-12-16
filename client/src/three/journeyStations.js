// Scroll maths for the "How it works" journey. Pure functions with no three.js import,
// shared by the React stage (copy and rail) and the 3D scene so both always agree.
// p is the scroll progress through the pinned section, from 0 to 1.

export const STATION_COUNT = 4

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

/** The station that owns p: 0 to STATION_COUNT - 1. Each station owns an equal slice. */
export function stationAt(p) {
  return Math.min(STATION_COUNT - 1, Math.max(0, Math.floor(p * STATION_COUNT)))
}

/** How far through station `index` p is: 0 before its slice, 1 after it. */
export function stationProgress(p, index) {
  return clamp01(p * STATION_COUNT - index)
}

/** The p to scroll to when jumping to a station: `at` of the way into its slice. */
export function stationTarget(index, at = 0.55) {
  return (index + at) / STATION_COUNT
}
