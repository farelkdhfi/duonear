'use client'

import { useEffect, useMemo, useState } from 'react'
import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import hello from '@/assets/fluffy/pink-hello.webp'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { EventRow } from '@/components/ui/event-row'
import { MonthCalendar, monthOf } from '@/components/ui/month-calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpace } from '@/features/relationship/space'
import { parseDateOnly, UTC, zonedNow } from '@/lib/date'
import { groupBy } from '@/lib/group-by'
import { usePlannerEvents } from '../queries'
import { useEventText } from '../use-event-text'
import { usePlannerRealtime } from '../use-planner-realtime'
import { EventFormDialog } from './event-form-dialog'
import { EventItem } from './event-item'

const MAX_NEXT = 4

export function PlannerScreen() {
  const t = useTranslations('planner')
  const format = useFormatter()
  const { relationship, personOf } = useSpace()
  const todayKey = zonedNow(useTimeZone()).dateKey
  const [selected, setSelected] = useState(todayKey)
  const [month, setMonth] = useState(monthOf(todayKey))
  const [isCreating, setIsCreating] = useState(false)
  const now = useMinute()
  const { rowOf } = useEventText(todayKey)
  const { data, isLoading, error, refetch } = usePlannerEvents(relationship.id)
  usePlannerRealtime({ relationshipId: relationship.id })

  const events = useMemo(() => data ?? [], [data])
  const byDay = useMemo(() => groupBy(events, (event) => event.event_date), [events])
  const startOf = (time: string | null) => time ?? '' // Plans for the whole day come first.
  const ofDay = [...(byDay.get(selected) ?? [])].sort((a, b) => startOf(a.start_time).localeCompare(startOf(b.start_time)))
  const next = events.filter((event) => event.event_date >= todayKey && event.event_date !== selected).slice(0, MAX_NEXT)

  function goTo(dateKey: string) {
    setSelected(dateKey)
    setMonth(monthOf(dateKey))
  }

  const addButton = (
    <Button onClick={() => setIsCreating(true)}>
      <Plus size={18} aria-hidden />
      {t('page.createEvent')}
    </Button>
  )
  return (
    <Page title={t('page.title')} description={t('page.description')} actions={addButton}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-6">
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            selected={selected}
            onSelect={setSelected}
            todayKey={todayKey}
            describeDay={(key) => byDay.has(key) ? t('calendar.plans', { count: byDay.get(key)!.length }) : undefined}
            renderMark={(key) => byDay.get(key)?.slice(0, 3).map((event) => (
              <span key={event.id} className={`mt-1 size-2 rounded-full ${personOf(event.created_by).tone === 'blue' ? 'bg-[#7fb6f2]' : 'bg-[#f08fbb]'}`} />
            ))}
          />
        </Card>

        <div className="space-y-8">
          <section aria-live="polite">
            <h2 className="mb-3 px-1 text-[20px] font-semibold tracking-[-0.02em] first-letter:uppercase">
              {format.dateTime(parseDateOnly(selected), { weekday: 'long', day: 'numeric', month: 'long', ...UTC })}
            </h2>
            {isLoading ? <Skeleton className="h-28 w-full !rounded-[28px]" />
              : error ? <ErrorState title={t('list.errorTitle')} onRetry={refetch} />
              : ofDay.length > 0 ? <ul className="space-y-3">{ofDay.map((event) => <EventItem key={event.id} event={event} now={now} />)}</ul>
              : (
                <Card surface="pink" className="flex p-6">
                  <EmptyState
                    image={hello}
                    title={t('timeline.emptyDayTitle')}
                    description={t(events.length === 0 ? 'list.emptyTitle' : 'timeline.emptyDayDescription')}
                    action={<Button size="sm" variant="quiet" onClick={() => setIsCreating(true)}>{t('list.addHere')}</Button>}
                  />
                </Card>
              )}
          </section>
          {next.length > 0 && (
            <section>
              <h2 className="mb-3 px-1 text-[20px] font-semibold tracking-[-0.02em]">{t('list.next')}</h2>
              <ul className="space-y-2.5">
                {next.map((event) => <EventRow key={event.id} {...rowOf(event)} onSelect={() => goTo(event.event_date)} />)}
              </ul>
            </section>
          )}
        </div>
      </div>
      <EventFormDialog
        key={selected}
        open={isCreating}
        onClose={() => setIsCreating(false)}
        defaultDate={selected}
        onCreated={goTo}
      />
    </Page>
  )
}

/** The current time, refreshed every minute. */
function useMinute() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
