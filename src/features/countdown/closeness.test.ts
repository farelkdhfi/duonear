import { describe, expect, it } from 'vitest'
import { splitSeconds } from '@/lib/time-left'
import { getDistance } from './closeness'

const trip = { created_at: '2026-06-01T00:00:00Z', meetup_date: '2026-06-11T00:00:00Z' }
const at = (date: string) => getDistance(trip, new Date(date).getTime())

describe('getDistance', () => {
  it('shrinks from one to zero as the day comes closer', () => {
    expect(at('2026-06-01T00:00:00Z')).toBe(1)
    expect(at('2026-06-06T00:00:00Z')).toBeCloseTo(0.5)
    expect(at('2026-06-11T00:00:00Z')).toBe(0)
    expect(at('2026-07-01T00:00:00Z')).toBe(0)
  })
  it('stays within range when the dates make no sense', () => {
    expect(at('2026-05-01T00:00:00Z')).toBe(1)
    expect(getDistance({ created_at: trip.meetup_date, meetup_date: trip.created_at }, 0)).toBe(0)
  })
})

describe('splitSeconds', () => {
  it('splits a number of seconds and never goes below zero', () => {
    expect(splitSeconds(90_061)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 })
    expect(splitSeconds(-5)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })
})
