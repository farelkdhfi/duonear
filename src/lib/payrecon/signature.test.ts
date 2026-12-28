// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isValidSignature } from './signature'

// A known value from PayRecon, so both sides are checked against the same result.
const signed = {
  secret: 'secret',
  timestamp: '1700000000',
  body: '{"id":"1"}',
  signature: 'v1=086f6aff7bd084c98679825129c5a64dbad88c760016d6d2c0fb123f27951d54',
}
const now = 1_700_000_000_000

describe('isValidSignature', () => {
  it('accepts a signature made by PayRecon', () => {
    expect(isValidSignature(signed, now)).toBe(true)
  })

  it.each([
    ['a changed body', { body: '{"id":"2"}' }],
    ['another secret', { secret: 'other' }],
    ['an empty secret', { secret: '' }],
    ['a changed time', { timestamp: '1700000001' }],
    ['a time that is not a number', { timestamp: 'now' }],
    ['a missing signature', { signature: '' }],
  ])('refuses %s', (_, change) => {
    expect(isValidSignature({ ...signed, ...change }, now)).toBe(false)
  })

  it.each([-301, 301])('refuses a request that is %i seconds off', (seconds) => {
    expect(isValidSignature(signed, now + seconds * 1000)).toBe(false)
  })
})
