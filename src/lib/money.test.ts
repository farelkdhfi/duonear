import { describe, expect, it } from 'vitest'
import { parseMoney } from './money'

describe('parseMoney', () => {
  it.each([
    ['1.250.000', 1_250_000],
    ['1,250,000', 1_250_000],
    ['Rp 500000', 500_000],
    [2_000_000, 2_000_000],
    [1500.5, 1500],
    ['1.250', 1250],
    ['', undefined],
    ['abc', undefined],
    [undefined, undefined],
  ])('reads %s', (input, amount) => expect(parseMoney(input)).toBe(amount))
})
