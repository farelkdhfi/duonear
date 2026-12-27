import { useFormatter, useTranslations } from 'next-intl'
import { UTC } from '@/lib/date'
import type { WeekDay } from '../week'

/** The last seven days. A dot shows who checked in. */
export function WeekStrip({ week, selected, onSelect }: {
  week: WeekDay[]
  selected: WeekDay
  onSelect: (key: string) => void
}) {
  const t = useTranslations('dashboard.checkin')
  const format = useFormatter()
  return (
    <div role="group" aria-label={t('week')} className="mx-auto grid max-w-[520px] grid-cols-7 gap-1 sm:gap-2">
      {week.map((day) => (
        <button
          key={day.key}
          type="button"
          aria-pressed={day === selected}
          aria-label={format.dateTime(day.date, { weekday: 'long', day: 'numeric', month: 'long', ...UTC })}
          onClick={() => onSelect(day.key)}
          className="flex flex-col items-center rounded-[20px] py-2.5 text-soft transition duration-200 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-blush active:scale-95 aria-pressed:bg-white aria-pressed:text-ink"
        >
          <span className="text-[13px]">{format.dateTime(day.date, { weekday: 'short', ...UTC })}</span>
          <span className={`text-[18px] font-semibold leading-tight tabular-nums ${day === selected ? '' : 'text-white'}`}>{day.date.getUTCDate()}</span>
          <span aria-hidden className="mt-1.5 flex h-2 gap-1">
            {day.partner && <span className="size-2 rounded-full bg-[#f08fbb]" />}
            {day.you && <span className="size-2 rounded-full bg-[#7fb6f2]" />}
          </span>
        </button>
      ))}
    </div>
  )
}
