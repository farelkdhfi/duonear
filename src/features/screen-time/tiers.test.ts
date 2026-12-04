import { describe, expect, it } from 'vitest'
import {
  SCREEN_TIME_TIERS,
  formatHours,
  getProgressToNextTier,
  getTierFromSeconds,
} from './tiers'

const hours = (h: number) => h * 3600

describe('SCREEN_TIME_TIERS', () => {
  it('punya 7 tier berurutan dan tanpa celah', () => {
    expect(SCREEN_TIME_TIERS).toHaveLength(7)

    SCREEN_TIME_TIERS.forEach((tier, i) => {
      expect(tier.level).toBe(i + 1)
      if (i > 0) expect(tier.minHours).toBe(SCREEN_TIME_TIERS[i - 1].maxHours)
    })
  })

  it('hanya tier terakhir yang tidak punya batas atas', () => {
    const unbounded = SCREEN_TIME_TIERS.filter((t) => t.maxHours === null)
    expect(unbounded).toHaveLength(1)
    expect(unbounded[0].level).toBe(7)
  })
})

describe('getTierFromSeconds', () => {
  it.each([
    [0, 1, 'Spark'],
    [hours(4.99), 1, 'Spark'],
    [hours(5), 2, 'Ember'], // batas bawah masuk tier berikutnya
    [hours(19.9), 2, 'Ember'],
    [hours(20), 3, 'Flame'],
    [hours(50), 4, 'Blaze'],
    [hours(100), 5, 'Inferno'],
    [hours(200), 6, 'Wildfire'],
    [hours(399), 6, 'Wildfire'],
    [hours(400), 7, 'Eternal Flame'],
    [hours(10_000), 7, 'Eternal Flame'],
  ])('%d detik -> tier %d (%s)', (seconds, level, name) => {
    const tier = getTierFromSeconds(seconds)
    expect(tier.level).toBe(level)
    expect(tier.name).toBe(name)
  })
})

describe('getProgressToNextTier', () => {
  it('menghitung persentase di tengah tier', () => {
    // tier 1: 0-5 jam. 2.5 jam = 50%
    const result = getProgressToNextTier(hours(2.5))
    expect(result.currentTier.level).toBe(1)
    expect(result.nextTier?.level).toBe(2)
    expect(result.progressPercentage).toBeCloseTo(50)
    expect(result.hoursUntilNextTier).toBeCloseTo(2.5)
  })

  it('di awal tier baru progress mulai dari 0', () => {
    const result = getProgressToNextTier(hours(5))
    expect(result.currentTier.level).toBe(2)
    expect(result.progressPercentage).toBeCloseTo(0)
  })

  it('tier tertinggi: 100% dan tidak ada tier berikutnya', () => {
    const result = getProgressToNextTier(hours(999))
    expect(result.nextTier).toBeNull()
    expect(result.progressPercentage).toBe(100)
    expect(result.hoursUntilNextTier).toBeNull()
  })
})

describe('formatHours', () => {
  it('formats English duration and localized decimals', () => {
    expect(formatHours(90, 'en')).toBe('1 minute')
    expect(formatHours(5400, 'en')).toBe('1.5 hours')
    expect(formatHours(5400, 'id')).toBe('1,5 jam')
  })
  it('di bawah 1 jam ditampilkan dalam menit', () => {
    expect(formatHours(0)).toBe('0 menit')
    expect(formatHours(90)).toBe('1 menit')
    expect(formatHours(59 * 60)).toBe('59 menit')
  })

  it('1 jam ke atas ditampilkan dengan 1 desimal', () => {
    expect(formatHours(hours(1))).toBe('1.0 jam')
    expect(formatHours(hours(2.55))).toBe('2.5 jam')
    expect(formatHours(hours(120))).toBe('120.0 jam')
  })
})
