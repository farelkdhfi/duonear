import { describe, expect, it } from 'vitest'
import type { DailyCheckin } from '@/features/checkins/types'
import { FACES } from '@/components/fluffy/faces'
import { facesFor, MOOD_FACES } from '@/features/checkins/mood-faces'
import { buildWeek, daysTogether } from './week'

const checkin = (user_id: string, checkin_date: string, mood: DailyCheckin['mood'] = 'happy') =>
  ({ id: `${user_id}-${checkin_date}`, user_id, checkin_date, mood }) as DailyCheckin

describe('buildWeek', () => {
  it('returns seven days, oldest first, ending today', () => {
    const week = buildWeek(undefined, 'me', '2026-03-02')
    expect(week.map((day) => day.key)).toEqual([
      '2026-02-24', '2026-02-25', '2026-02-26', '2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02',
    ])
    expect(week.at(-1)).toMatchObject({ daysAgo: 0, you: null, partner: null })
  })
  it('puts each check-in on the right day and person', () => {
    const week = buildWeek([checkin('me', '2026-03-02'), checkin('you', '2026-03-01', 'sad'), checkin('me', '2026-01-01')], 'me', '2026-03-02')
    expect(week[6].you?.mood).toBe('happy')
    expect(week[6].partner).toBeNull()
    expect(week[5].partner?.mood).toBe('sad')
    expect(week.filter((day) => day.you)).toHaveLength(1)
  })
})

describe('daysTogether', () => {
  it('counts calendar days and never shows zero', () => {
    expect(daysTogether('2026-10-14', '2026-12-28')).toBe(75)
    expect(daysTogether('2026-12-28', '2026-12-28')).toBe(1)
  })
  it('ignores a missing or broken date', () => {
    expect(daysTogether(null, '2026-12-28')).toBeNull()
    expect(daysTogether('soon', '2026-12-28')).toBeNull()
  })
})

describe('mood faces', () => {
  it('only uses faces that exist, and sleeps without a check-in', () => {
    for (const face of Object.values(MOOD_FACES).flat()) expect(FACES).toHaveProperty(face)
    expect(facesFor(null)).toEqual(['doze'])
    expect(facesFor(checkin('me', '2026-03-02', 'sad'))).toBe(MOOD_FACES.sad)
  })
})
