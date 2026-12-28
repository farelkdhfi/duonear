'use client'

import { useFormatter, useTranslations } from 'next-intl'

/** Says how long ago something happened. After a week it gives the date. */
export function useRelativeTime() {
  const t = useTranslations('common.ago')
  const format = useFormatter()
  return (value: string) => {
    const date = new Date(value)
    const minutes = Math.floor((Date.now() - date.getTime()) / 60_000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    if (minutes < 1) return t('now')
    if (minutes < 60) return t('minutes', { count: minutes })
    if (hours < 24) return t('hours', { count: hours })
    if (days < 7) return t('days', { count: days })
    return format.dateTime(date, { day: 'numeric', month: 'short' })
  }
}
