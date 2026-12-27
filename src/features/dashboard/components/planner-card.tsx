'use client'

import { useState } from 'react'
import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import hello from '@/assets/fluffy/pink-hello.webp'
import { Button } from '@/components/ui/button'
import { EventRow } from '@/components/ui/event-row'
import { usePlannerEvents } from '@/features/planner/queries'
import type { PlannerEvent } from '@/features/planner/types'
import { parseDateOnly, UTC, wallClock, zonedNow } from '@/lib/date'
import { SummaryCard } from './summary-card'

const MAX_EVENTS = 3

/** Turns a date into "Tomorrow, 7:00 PM" in the language of the reader. */
function useEventText(todayKey: string) {
  const t = useTranslations('dashboard.planner')
  const tr = useTranslations('common.relative')
  const format = useFormatter()

  const relative = (dateKey: string) => {
    const days = Math.round((parseDateOnly(dateKey).getTime() - parseDateOnly(todayKey).getTime()) / 86_400_000)
    if (days === 0) return tr('today')
    if (days === 1) return tr('tomorrow')
    if (days === -1) return tr('yesterday')
    return days > 0 ? tr('inDays', { count: days }) : tr('daysAgo', { count: -days })
  }
  const time = ({ is_all_day, start_time }: PlannerEvent) => {
    if (is_all_day || !start_time) return t('allDay')
    const [hours, minutes] = start_time.split(':').map(Number)
    return format.dateTime(wallClock(hours, minutes), { hour: 'numeric', minute: '2-digit', ...UTC })
  }
  return (event: PlannerEvent) => {
    const date = parseDateOnly(event.event_date)
    return {
      top: format.dateTime(date, { month: 'short', ...UTC }),
      day: date.getUTCDate(),
      detail: `${relative(event.event_date)}, ${time(event)}`,
    }
  }
}

export function PlannerCard({ relationshipId }: { relationshipId: string }) {
  const t = useTranslations('dashboard.planner')
  const todayKey = zonedNow(useTimeZone()).dateKey
  const eventText = useEventText(todayKey)
  const [wantsPast, setWantsPast] = useState(false)
  const query = usePlannerEvents(relationshipId)

  const events = query.data ?? [] // Earliest first.
  const past = events.filter((event) => event.event_date < todayKey).reverse()
  const showsPast = wantsPast && past.length > 0
  const shown = (showsPast ? past : events.filter((event) => event.event_date >= todayKey)).slice(0, MAX_EVENTS)
  return (
    <SummaryCard
      name="planner"
      href="/planner"
      surface="pink"
      emptyImage={hello}
      query={query}
      isEmpty={shown.length === 0}
      actions={past.length > 0 && (
        <Button variant="quiet" size="sm" aria-pressed={showsPast} onClick={() => setWantsPast(!showsPast)} className="aria-pressed:bg-white aria-pressed:text-ink">
          {t('past')}
        </Button>
      )}
    >
      <ul className="space-y-2.5">
        {shown.map((event, i) => (
          <EventRow key={event.id} title={event.title} highlighted={i === 0 && !showsPast} {...eventText(event)} />
        ))}
      </ul>
    </SummaryCard>
  )
}
