import { describe, expect, it } from 'vitest'
import { distanceAt, STORY } from './story-timeline'

describe('scroll story', () => {
  it('starts and ends with the pair side by side', () => {
    expect(distanceAt(0)).toBe(0)
    expect(distanceAt(1)).toBe(0)
  })

  it('keeps them fully apart while the messages are shown', () => {
    expect(distanceAt(STORY.messages.in[0])).toBe(1)
    expect(distanceAt(STORY.messages.out[0])).toBe(1)
  })

  it('stays between 0 and 1 when the page overscrolls', () => {
    for (let p = -0.2; p <= 1.2; p += 0.05) {
      expect(distanceAt(p)).toBeGreaterThanOrEqual(0)
      expect(distanceAt(p)).toBeLessThanOrEqual(1)
    }
  })

  it('never shows two headlines at once', () => {
    expect(STORY.hero.out[1]).toBeLessThanOrEqual(STORY.far.in[0])
    expect(STORY.far.out[1]).toBeLessThanOrEqual(STORY.close.in[0])
  })
})
