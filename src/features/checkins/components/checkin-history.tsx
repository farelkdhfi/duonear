'use client'

import { useState } from 'react'
import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { MoodImage } from '@/components/fluffy/mood-image'
import { Page } from '@/components/layout/page'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { ErrorState } from '@/components/ui/error-state'
import { MonthCalendar, monthOf } from '@/components/ui/month-calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpace, type Person } from '@/features/relationship/space'
import { parseDateOnly, UTC, zonedNow } from '@/lib/date'
import { useCheckinHistoryEntries, useCheckinMonth } from '../queries'
import type { DailyCheckin, DailyCheckinHistoryEntry } from '../types'
import { useCheckinRealtime } from '../use-checkin-realtime'
import { MoodMeters } from './mood-meters'

const noteFields = ['liked_today', 'disliked_today', 'needs_from_partner', 'note'] as const

export function CheckinHistory() {
  const t = useTranslations('checkins')
  const format = useFormatter()
  const { relationship, you, partner } = useSpace()
  const todayKey = zonedNow(useTimeZone()).dateKey
  const [month, setMonth] = useState(monthOf(todayKey))
  const [selected, setSelected] = useState(todayKey)
  const { data = [], isLoading, error, refetch } = useCheckinMonth(relationship.id, month)
  useCheckinRealtime({ relationshipId: relationship.id })

  const people = [partner, you]
  const checkinOf = (person: Person, dateKey: string) =>
    data.find((checkin) => checkin.checkin_date === dateKey && (checkin.user_id === you.id) === (person === you))

  function changeMonth(next: string) {
    setMonth(next)
    setSelected(next === monthOf(todayKey) ? todayKey : next)
  }

  return (
    <Page title={t('history.title')} description={t('history.description')} back={{ href: '/check-in', label: t('history.backToCheckin') }}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-6">
          <MonthCalendar
            month={month}
            onMonthChange={changeMonth}
            selected={selected}
            onSelect={setSelected}
            todayKey={todayKey}
            lastKey={todayKey}
            describeDay={(key) => people.flatMap((person) => {
              const checkin = checkinOf(person, key)
              return checkin ? `${person.name}: ${t(`moods.${checkin.mood}`)}` : []
            }).join(', ') || undefined}
            renderMark={(key) => people.map((person) => {
              const checkin = checkinOf(person, key)
              return checkin && <MoodImage key={person.tone} tone={person.tone} mood={checkin.mood} className="w-5 sm:w-6" />
            })}
          />
        </Card>
        <section aria-live="polite" className="space-y-4">
          <h2 className="px-1 text-[20px] font-semibold tracking-[-0.02em] first-letter:uppercase">
            {format.dateTime(parseDateOnly(selected), { weekday: 'long', day: 'numeric', month: 'long', ...UTC })}
          </h2>
          {error
            ? <ErrorState title={t('history.loadError')} onRetry={refetch} />
            : people.map((person) => isLoading
              ? <Card key={person.tone} surface={person.tone} className="h-32 p-6"><Skeleton className="h-6 w-40" /></Card>
              : <DayOf key={person.tone} person={person} checkin={checkinOf(person, selected)} />)}
        </section>
      </div>
    </Page>
  )
}

function DayOf({ person, checkin }: { person: Person; checkin?: DailyCheckin }) {
  const t = useTranslations('checkins')
  const [showsChanges, setShowsChanges] = useState(false)
  const { data: entries = [] } = useCheckinHistoryEntries(checkin?.id)
  return (
    <Card surface={person.tone} className="p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <Avatar name={person.name} url={person.avatarUrl} tone={person.tone} />
        <h3 className="min-w-0 truncate text-[17px] font-medium">{person.name}</h3>
      </div>
      {checkin ? (
        <>
          <div className="mt-4 flex items-center gap-5">
            <MoodImage tone={person.tone} mood={checkin.mood} className="w-24 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="mb-2 text-[22px] font-semibold tracking-[-0.02em]">{t(`moods.${checkin.mood}`)}</p>
              <MoodMeters checkin={checkin} tone={person.tone} />
            </div>
          </div>
          <Notes checkin={checkin} />
          {entries.length > 1 && (
            <Button variant="quiet" size="sm" className="mt-5" onClick={() => setShowsChanges(true)}>
              {t('changes.open', { count: entries.length })}
            </Button>
          )}
          <Changes open={showsChanges} onClose={() => setShowsChanges(false)} person={person} entries={entries} />
        </>
      ) : <p className="mt-3 text-[15px] text-soft">{t('history.noCheckin')}</p>}
    </Card>
  )
}

function Notes({ checkin }: { checkin: Pick<DailyCheckin, (typeof noteFields)[number]> }) {
  const t = useTranslations('checkins.details')
  const filled = noteFields.filter((field) => checkin[field])
  if (filled.length === 0) return null
  return (
    <dl className="mt-5 space-y-3.5">
      {filled.map((field) => (
        <div key={field}>
          <dt className="text-[14px] text-soft">{t(field)}</dt>
          <dd className="mt-0.5 whitespace-pre-line break-words text-[16px] leading-[1.5]">{checkin[field]}</dd>
        </div>
      ))}
    </dl>
  )
}

function Changes({ open, onClose, person, entries }: {
  open: boolean
  onClose: () => void
  person: Person
  entries: DailyCheckinHistoryEntry[]
}) {
  const t = useTranslations('checkins')
  const format = useFormatter()
  return (
    <Dialog open={open} onClose={onClose} title={t('changes.title', { name: person.name })} description={t('changes.description')}>
      <ol className="space-y-3">
        {[...entries].reverse().map((entry) => (
          <li key={entry.id} className="rounded-[24px] bg-white/[0.06] p-4">
            <div className="flex items-center gap-4">
              <MoodImage tone={person.tone} mood={entry.mood} className="w-16 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="mb-1.5 flex justify-between gap-3 text-[17px] font-semibold">
                  {t(`moods.${entry.mood}`)}
                  <time dateTime={entry.changed_at} className="text-[14px] font-normal text-soft">
                    {format.dateTime(new Date(entry.changed_at), { hour: '2-digit', minute: '2-digit' })}
                  </time>
                </p>
                <MoodMeters checkin={entry} tone={person.tone} />
              </div>
            </div>
            <Notes checkin={entry} />
          </li>
        ))}
      </ol>
    </Dialog>
  )
}
