import { Vector3 } from 'three'

/** Height of the floor in scene units. A character's radius is 1. */
export const FLOOR = -1.04

/** Small deterministic random, so the fur looks the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const gauss = (random: () => number) =>
  Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.2832 * random())

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}

export const dirFrom = (yaw: number, pitch: number) =>
  new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
