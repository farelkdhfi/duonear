import { describe, expect, it } from 'vitest'
import { COATS } from '@/components/fluffy/coats'
import { MOOD_COATS, MOOD_FACES } from './mood-faces'

describe('mood colours', () => {
  it('gives every mood a colour of its own', () => {
    expect(Object.keys(MOOD_COATS).sort()).toEqual(Object.keys(MOOD_FACES).sort())
    expect(new Set(Object.values(MOOD_COATS)).size).toBe(5)
  })

  // Dark fur made the characters look scary.
  it.each(Object.entries(COATS))('keeps the %s coat light', (_name, { base }) => {
    const channels = [1, 3, 5].map((at) => parseInt(base.slice(at, at + 2), 16))
    expect(Math.max(...channels)).toBeGreaterThan(235)
    expect(Math.min(...channels)).toBeGreaterThan(125)
  })
})
