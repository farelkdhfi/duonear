import type { DailyCheckin } from '@/features/checkins/types'
import { addDays, parseDateOnly, toDateKey } from '@/lib/date'

export interface WeekDay {
  key: string
  date: Date
  /** 0 is today, 1 is yesterday. */
  daysAgo: number
  you: DailyCheckin | null
  partner: DailyCheckin | null
}

/** The last seven days, oldest first, with what each of you checked in. */
export function buildWeek(checkins: DailyCheckin[] | undefined, yourId: string, todayKey: string): WeekDay[] {
  const today = parseDateOnly(todayKey)
  return Array.from({ length: 7 }, (_, i) => {
    const daysAgo = 6 - i
    const date = addDays(today, -daysAgo)
    const key = toDateKey(date)
    const ofDay = (checkins ?? []).filter((checkin) => checkin.checkin_date === key)
    return {
      key,
      date,
      daysAgo,
      you: ofDay.find((checkin) => checkin.user_id === yourId) ?? null,
      partner: ofDay.find((checkin) => checkin.user_id !== yourId) ?? null,
    }
  })
}

/** Counts the first day as day one. Null when the start date is missing or broken. */
export function daysTogether(startedAt: string | null, todayKey: string) {
  if (!startedAt) return null
  const days = Math.round((parseDateOnly(todayKey).getTime() - parseDateOnly(startedAt).getTime()) / 86_400_000)
  return Number.isNaN(days) ? null : Math.max(1, days)
}
