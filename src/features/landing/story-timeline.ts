/** Ramps from 0 to 1 while `value` moves from `start` to `end`. */
function ramp(value: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

/**
 * The scroll story, as fractions of the pinned section. The pair starts close,
 * drifts apart, and finds back together.
 */
export const STORY = {
  hero: { out: [0.05, 0.15] },
  far: { in: [0.2, 0.28], out: [0.5, 0.56] },
  close: { in: [0.62, 0.7] },
  messages: { in: [0.32, 0.38], out: [0.52, 0.58] },
} as const

/** How far apart the pair is at a scroll position, from 0 to 1. */
export function distanceAt(progress: number) {
  const value = ramp(progress, 0.1, 0.32) - ramp(progress, 0.56, 0.84)
  return Math.round(value * 1000) / 1000
}
