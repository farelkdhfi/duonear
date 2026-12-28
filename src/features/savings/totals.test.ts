import { describe, expect, it } from 'vitest'
import { percentOf, sumSavings } from './totals'

describe('sumSavings', () => {
  it('splits the total between both people, also for amounts that arrive as text', () => {
    expect(sumSavings([{ user_id: 'me', amount: 100 }, { user_id: 'you', amount: '50' }, { user_id: 'me', amount: 25 }], 'me'))
      .toEqual({ yours: 125, partners: 50, total: 175 })
    expect(sumSavings(undefined, 'me').total).toBe(0)
  })
})

describe('percentOf', () => {
  it('only says 100 when the target is reached', () => {
    expect(percentOf(999, 1000)).toBe(99)
    expect(percentOf(1000, 1000)).toBe(100)
    expect(percentOf(5000, 1000)).toBe(100)
    expect(percentOf(5000, null)).toBe(0)
  })
})
