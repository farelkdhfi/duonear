import { describe, expect, it } from 'vitest'
import { getCategoryInfo, QNA_CATEGORIES } from './category-info'
import type { QnaCategory } from './types'
describe('Q&A categories', () => {
  it('contains exactly the five supported categories', () => {
    expect(QNA_CATEGORIES.map(c=>c.id)).toEqual(['love_and_us','deep_talk','future','memories','fun_and_random'])
  })
  it.each(QNA_CATEGORIES)('resolves $id', category => {
    expect(getCategoryInfo(category.id)).toEqual(category)
    expect(category.emoji).not.toBe('')
    expect(category.cardColor).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('falls back to first category for unknown runtime value', () => {
    expect(getCategoryInfo('unknown' as QnaCategory)).toBe(QNA_CATEGORIES[0])
  })
})
