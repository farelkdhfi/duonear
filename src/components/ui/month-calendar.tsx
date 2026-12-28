'use client'

import { useMemo, type ReactNode } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, calendarDate, parseDateOnly, startOfWeek, toDateKey, UTC } from '@/lib/date'
import { Button } from './button'

/** The first day of the month that holds this date, as YYYY-MM-DD. */
export const monthOf = (dateKey: string) => `${dateKey.slice(0, 7)}-01`

const shiftMonth = (month: string, by: number) => {
  const date = parseDateOnly(month)
  return toDateKey(calendarDate(date.getUTCFullYear(), date.getUTCMonth() + by, 1))
}

interface MonthCalendarProps {
  /** The visible month, as given by `monthOf`. */
  month: string
  onMonthChange: (month: string) => void
  selected: string
  onSelect: (dateKey: string) => void
  todayKey: string
  /** What sits below the number of a day. */
  renderMark?: (dateKey: string) => ReactNode
  /** Adds to what a screen reader says about a day. */
  describeDay?: (dateKey: string) => string | undefined
  /** Days after this one cannot be picked. */
  lastKey?: string
}

export function MonthCalendar({ month, onMonthChange, selected, onSelect, todayKey, renderMark, describeDay, lastKey }: MonthCalendarProps) {
  const t = useTranslations('common.calendar')
  const format = useFormatter()
  const days = useMemo(() => {
    const first = parseDateOnly(month)
    const start = startOfWeek(first)
    const total = calendarDate(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate()
    const offset = Math.round((first.getTime() - start.getTime()) / 86_400_000)
    return Array.from({ length: Math.ceil((offset + total) / 7) * 7 }, (_, i) => toDateKey(addDays(start, i)))
  }, [month])

  return (
    <div>
      <div className="mb-4 flex items-center gap-1.5">
        <h2 aria-live="polite" className="mr-auto text-[20px] font-semibold tracking-[-0.02em] first-letter:uppercase">
          {format.dateTime(parseDateOnly(month), { month: 'long', year: 'numeric', ...UTC })}
        </h2>
        {(month !== monthOf(todayKey) || selected !== todayKey) && (
          <Button variant="quiet" size="sm" onClick={() => { onMonthChange(monthOf(todayKey)); onSelect(todayKey) }}>{t('today')}</Button>
        )}
        <Button variant="quiet" size="icon" aria-label={t('previousMonth')} onClick={() => onMonthChange(shiftMonth(month, -1))}>
          <ChevronLeft size={18} aria-hidden />
        </Button>
        <Button variant="quiet" size="icon" aria-label={t('nextMonth')} disabled={!!lastKey && shiftMonth(month, 1) > lastKey} onClick={() => onMonthChange(shiftMonth(month, 1))}>
          <ChevronRight size={18} aria-hidden />
        </Button>
      </div>
      <div aria-hidden className="grid grid-cols-7 pb-1.5 text-center text-[13px] text-faint">
        {days.slice(0, 7).map((key) => <span key={key}>{format.dateTime(parseDateOnly(key), { weekday: 'short', ...UTC })}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((key) => {
          if (monthOf(key) !== month) return <span key={key} />
          const extra = describeDay?.(key)
          const name = format.dateTime(parseDateOnly(key), { weekday: 'long', day: 'numeric', month: 'long', ...UTC })
          return (
            <button
              key={key}
              type="button"
              disabled={!!lastKey && key > lastKey}
              aria-pressed={key === selected}
              aria-current={key === todayKey ? 'date' : undefined}
              aria-label={extra ? `${name}, ${extra}` : name}
              onClick={() => onSelect(key)}
              className="flex h-14 flex-col items-center gap-1 rounded-[18px] pt-2 text-[16px] font-medium tabular-nums transition duration-200 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-blush active:scale-95 disabled:pointer-events-none disabled:text-white/25 aria-[current=date]:not-aria-pressed:text-blush aria-pressed:bg-white aria-pressed:text-ink sm:h-16"
            >
              <span className="leading-tight">{Number(key.slice(8))}</span>
              <span aria-hidden className="flex h-5 items-start justify-center gap-0.5">{renderMark?.(key)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
