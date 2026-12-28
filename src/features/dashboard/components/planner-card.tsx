'use client'

import { useState } from 'react'
import { useTimeZone, useTranslations } from 'next-intl'
import hello from '@/assets/fluffy/pink-hello.webp'
import { Button } from '@/components/ui/button'
import { EventRow } from '@/components/ui/event-row'
import { usePlannerEvents } from '@/features/planner/queries'
import { useEventText } from '@/features/planner/use-event-text'
import { zonedNow } from '@/lib/date'
import { SummaryCard } from './summary-card'

const MAX_EVENTS = 3

export function PlannerCard({ relationshipId }: { relationshipId: string }) {
  const t = useTranslations('dashboard.planner')
  const todayKey = zonedNow(useTimeZone()).dateKey
  const { rowOf } = useEventText(todayKey)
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
          <EventRow key={event.id} highlighted={i === 0 && !showsPast} {...rowOf(event)} />
        ))}
      </ul>
    </SummaryCard>
  )
}
