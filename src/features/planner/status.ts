import { zonedNow } from '@/lib/date'
import type { PlannerEvent } from './types'

export type EventStatus = 'inProgress' | 'upcoming' | 'done'

const DEFAULT_DURATION_MIN = 60

function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + (minutes || 0)
}

/** Where a plan stands right now. Without an end time it lasts an hour. */
export function getEventStatus(event: Pick<PlannerEvent, 'event_date' | 'start_time' | 'end_time' | 'is_all_day'>, now: Date, timeZone?: string): EventStatus {
  const { dateKey: todayKey, minutes } = zonedNow(timeZone, now)
  if (event.event_date > todayKey) return 'upcoming'
  if (event.event_date < todayKey) return 'done'
  if (event.is_all_day || !event.start_time) return 'inProgress'
  const start = toMinutes(event.start_time)
  const end = event.end_time ? toMinutes(event.end_time) : start + DEFAULT_DURATION_MIN
  if (minutes < start) return 'upcoming'
  return minutes < end ? 'inProgress' : 'done'
}
