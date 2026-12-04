import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  formatRupiah,
  getCurrentMilestoneLabel,
  getReachedMilestones,
  getTotalDaysLdr,
  milestoneLabels,
  summarizeGoalsForWrapped,
  summarizeMeetupsForWrapped,
  summarizeScreenTimeForWrapped,
} from './utils'
import type { GoalWithSavings } from '@/features/goals/types'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-01T00:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getTotalDaysLdr', () => {
  it('menghitung selisih hari', () => {
    expect(getTotalDaysLdr('2026-11-21T00:00:00.000Z')).toBe(10)
  })

  it('0 di hari yang sama', () => {
    expect(getTotalDaysLdr('2026-12-01T00:00:00.000Z')).toBe(0)
  })

  it('membulatkan ke bawah', () => {
    expect(getTotalDaysLdr('2026-11-30T12:00:00.000Z')).toBe(0)
  })
})

describe('getReachedMilestones', () => {
  it.each([
    [0, []],
    [99, []],
    [100, ['100_days']],
    [181, ['100_days']],
    [182, ['100_days', '6_months']],
    [365, ['100_days', '6_months', '1_year']],
    [924, ['100_days', '6_months', '1_year']],
  ])('%d hari -> %j', (days, expected) => {
    expect(getReachedMilestones(days)).toEqual(expected)
  })
})

describe('getCurrentMilestoneLabel', () => {
  it('formats milestones in English', () => {
    expect(getCurrentMilestoneLabel(1, 'en')).toBe('1 day')
    expect(getCurrentMilestoneLabel(365, 'en')).toBe('1 year')
    expect(getCurrentMilestoneLabel(924, 'en')).toBe('2 years 6 months')
  })
  it.each([
    [0, '0 Hari'],
    [42, '42 Hari'],
    [100, '100 Hari'],
    [181, '100 Hari'],
    [182, '6 Bulan'],
    [300, '10 Bulan'],
    [365, '1 Tahun'],
    [400, '1 Tahun 1 Bulan'],
    [730, '2 Tahun'],
  ])('%d hari -> "%s"', (days, expected) => {
    expect(getCurrentMilestoneLabel(days)).toBe(expected)
  })

  // regresi: 924 hari sempat tampil sebagai "1 Tahun"
  it('924 hari bukan lagi "1 Tahun" melainkan "2 Tahun 6 Bulan"', () => {
    expect(getCurrentMilestoneLabel(924)).toBe('2 Tahun 6 Bulan')
  })
})

describe('milestoneLabels', () => {
  it('punya label untuk semua milestone', () => {
    expect(milestoneLabels['100_days']).toBe('100 Hari')
    expect(milestoneLabels['6_months']).toBe('6 Bulan')
    expect(milestoneLabels['1_year']).toBe('1 Tahun')
  })
})


describe('summarizeGoalsForWrapped', () => {
  const timestamp = '2026-12-01T00:00:00.000Z'

  const baseGoal: GoalWithSavings = {
    id: 'g0',
    relationship_id: 'r1',
    created_by: 'u1',
    title: '',
    description: null,
    category: 'other',
    target_amount: null,
    deadline: null,
    cover_image_url: null,
    created_at: timestamp,
    updated_at: timestamp,
    savings: [],
  }

  function createGoal(
    id: string,
    title: string,
    category: GoalWithSavings['category'],
    targetAmount: number | null,
    amounts: number[],
  ): GoalWithSavings {
    return {
      ...baseGoal,
      id,
      title,
      category,
      target_amount: targetAmount,
      savings: amounts.map((amount, index) => ({
        id: `${id}-saving-${index + 1}`,
        goal_id: id,
        user_id: 'u1',
        amount,
        note: null,
        created_at: timestamp,
      })),
    }
  }

  const goals: GoalWithSavings[] = [
    createGoal('g1', 'Rumah', 'house', 1000, [250, 250]),
    createGoal('g2', 'Liburan', 'vacation', null, [300]),
    createGoal('g3', 'Menikah', 'wedding', 100, [500]),
    createGoal('g4', 'Kosong', 'other', 500, []),
  ]

  const result = summarizeGoalsForWrapped(goals)

  it('menjumlahkan total tabungan semua goal', () => {
    expect(result.totalSavedAllGoals).toBe(1300)
    expect(result.totalGoalsCount).toBe(4)
  })

  it('menghitung progress per goal', () => {
    expect(result.goals[0]).toMatchObject({
      goalId: 'g1',
      totalSaved: 500,
      progressPercentage: 50,
    })
  })

  it('progress null kalau tidak ada target', () => {
    expect(result.goals[1].progressPercentage).toBeNull()
  })

  it('progress dibatasi maksimal 100', () => {
    expect(result.goals[2].progressPercentage).toBe(100)
  })

  it('goal tanpa tabungan = 0', () => {
    expect(result.goals[3]).toMatchObject({
      totalSaved: 0,
      progressPercentage: 0,
    })
  })

  it('list kosong tidak error', () => {
    expect(summarizeGoalsForWrapped([])).toEqual({
      totalSavedAllGoals: 0,
      totalGoalsCount: 0,
      goals: [],
    })
  })
})


describe('summarizeMeetupsForWrapped', () => {
  it('menghitung jumlah dan total jarak', () => {
    expect(
      summarizeMeetupsForWrapped([{ distance_km: 100 }, { distance_km: 50.5 }]),
    ).toEqual({ totalMeetups: 2, totalDistanceKm: 150.5 })
  })

  it('jarak null dianggap 0 tapi tetap terhitung sebagai pertemuan', () => {
    expect(
      summarizeMeetupsForWrapped([{ distance_km: null }, { distance_km: 20 }]),
    ).toEqual({ totalMeetups: 2, totalDistanceKm: 20 })
  })

  it('kosong', () => {
    expect(summarizeMeetupsForWrapped([])).toEqual({ totalMeetups: 0, totalDistanceKm: 0 })
  })
})

describe('summarizeScreenTimeForWrapped', () => {
  it('null kalau tidak ada data', () => {
    expect(summarizeScreenTimeForWrapped(null)).toBeNull()
  })

  it('memetakan tier dan tema', () => {
    expect(
      summarizeScreenTimeForWrapped({ total_seconds: 60 * 3600, icon_theme: 'heart' }),
    ).toEqual({ totalSeconds: 216000, tierLevel: 4, tierName: 'Blaze', iconTheme: 'heart' })
  })
})

describe('formatRupiah', () => {
  // Intl memakai spasi non-breaking (U+00A0); normalkan supaya test stabil antar environment
  const normalize = (s: string) => s.replace(/\s/g, ' ')

  it('memformat dengan pemisah ribuan titik tanpa desimal', () => {
    expect(normalize(formatRupiah(17999))).toBe('Rp 17.999')
    expect(normalize(formatRupiah(1500000))).toBe('Rp 1.500.000')
    expect(normalize(formatRupiah(0))).toBe('Rp 0')
  })

  it('membulatkan desimal', () => {
    expect(normalize(formatRupiah(1000.6))).toBe('Rp 1.001')
  })
})
