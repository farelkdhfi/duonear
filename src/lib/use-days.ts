'use client'

import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { addDays, parseDateOnly, toDateKey, UTC, zonedNow } from './date'

/** For lists grouped by day: which day something belongs to, and what that day is called. */
export function useDays() {
  const t = useTranslations('common.relative')
  const format = useFormatter()
  const timeZone = useTimeZone()
  const today = zonedNow(timeZone).dateKey
  return {
    dayOf: (timestamp: string) => zonedNow(timeZone, new Date(timestamp)).dateKey,
    dayTitle: (day: string) => {
      if (day === today) return t('today')
      if (day === toDateKey(addDays(parseDateOnly(today), -1))) return t('yesterday')
      return format.dateTime(parseDateOnly(day), { weekday: 'long', day: 'numeric', month: 'long', ...UTC })
    },
  }
}
