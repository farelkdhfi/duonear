import { useFormatter, useTranslations } from 'next-intl'
import { parseDateOnly, UTC, wallClock } from '@/lib/date'
import type { PlannerEvent } from './types'

/** Puts dates and times of plans in the words of the reader, like "Tomorrow, 7:00 PM". */
export function useEventText(todayKey: string) {
  const t = useTranslations('planner.time')
  const tr = useTranslations('common.relative')
  const format = useFormatter()

  const clock = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return format.dateTime(wallClock(hours, minutes), { hour: 'numeric', minute: '2-digit', ...UTC })
  }
  const relativeDay = (dateKey: string) => {
    const days = Math.round((parseDateOnly(dateKey).getTime() - parseDateOnly(todayKey).getTime()) / 86_400_000)
    if (days === 0) return tr('today')
    if (days === 1) return tr('tomorrow')
    if (days === -1) return tr('yesterday')
    return days > 0 ? tr('inDays', { count: days }) : tr('daysAgo', { count: -days })
  }
  const timeOf = ({ is_all_day, start_time, end_time }: PlannerEvent) => {
    if (is_all_day || !start_time) return t('allDay')
    return end_time ? `${clock(start_time)} – ${clock(end_time)}` : clock(start_time)
  }
  /** The parts that an `EventRow` shows. */
  const rowOf = (event: PlannerEvent) => {
    const date = parseDateOnly(event.event_date)
    return {
      top: format.dateTime(date, { month: 'short', ...UTC }),
      day: date.getUTCDate(),
      title: event.title,
      detail: `${relativeDay(event.event_date)}, ${timeOf(event)}`,
    }
  }
  return { relativeDay, timeOf, rowOf }
}
