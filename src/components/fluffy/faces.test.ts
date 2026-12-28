import { describe, expect, it } from 'vitest'
import { ALONE, APART, DUETS, FACES, pickFace, POKES, REST, REUNION } from './faces'

const poseKeys = Object.keys(REST)
const extras = ['time', 'shake', 'talk', 'nod', 'puff', 'slow']

describe('fluffy faces', () => {
  it.each(Object.entries(FACES))('%s only uses known values', (_name, face) => {
    for (const key of Object.keys(face)) expect([...poseKeys, ...extras]).toContain(key)
    expect(face.time[0]).toBeGreaterThan(0)
    expect(face.time[1]).toBeGreaterThanOrEqual(face.time[0])
  })

  it('names existing faces in every list', () => {
    const used = [
      ...ALONE,
      ...APART,
      ...[...DUETS, REUNION].flat().map(([, face]) => face),
      ...POKES.flatMap(({ first, then, other }) => [first, then, other]),
    ]
    for (const name of used) expect(FACES).toHaveProperty(name)
  })

  it('gives both characters a part in every scene, in order', () => {
    for (const scene of [...DUETS, REUNION]) {
      expect(new Set(scene.map(([who]) => who))).toEqual(new Set(['a', 'b']))
      const times = scene.map(([, , at]) => at)
      expect(times).toEqual([...times].sort((x, y) => x - y))
    }
  })

  // A character never repeats one of its last six moods, so it needs more.
  it('has enough moods to stay unpredictable', () => {
    expect(new Set(ALONE).size).toBeGreaterThan(8)
  })

  it('avoids recent moods, unless there is nothing else', () => {
    expect(pickFace(['happy', 'laugh'], ['happy'])).toBe('laugh')
    expect(pickFace(['happy'], ['happy', 'laugh'])).toBe('happy')
  })
})
