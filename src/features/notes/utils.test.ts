import { describe, expect, it } from 'vitest'
import { getNoteColor } from './utils'
describe('Note palette', () => {
  it.each([null, ''])('uses neutral palette for %s', category => expect(getNoteColor(category)).toEqual({bg:'bg-neutral-50',border:'border-neutral-100',accent:'bg-neutral-400',text:'text-neutral-500'}))
  it.each(['a','b','c','d','e','f','旅行','long-category'.repeat(20)])('is stable for category %s', category => {
    expect(getNoteColor(category)).toEqual(getNoteColor(category))
    expect(getNoteColor(category).bg).toMatch(/^bg-(pink|blue|amber|emerald|purple|orange)-50$/)
  })
  it('distributes simple categories across all six palettes', () => expect(new Set(['a','b','c','d','e','f'].map(category=>getNoteColor(category).bg)).size).toBe(6))
})
