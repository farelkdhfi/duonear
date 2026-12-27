'use client'

import { useEffect, useMemo, useState } from 'react'
import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { FluffyPair, useFluffyDirector, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { Avatar } from '@/components/ui/avatar'
import { ButtonLink } from '@/components/ui/button'
import { useCheckinHistory } from '@/features/checkins/queries'
import type { RelationshipDetails, RelationshipMember } from '@/features/relationship/types'
import { parseDateOnly, UTC, zonedNow } from '@/lib/date'
import { facesFor } from '../mood-faces'
import { buildWeek, daysTogether } from '../week'
import { MoodSummary } from './mood-summary'
import { WeekStrip } from './week-strip'

interface CoupleSectionProps {
  relationship: RelationshipDetails['relationship']
  you: RelationshipMember
  partner: RelationshipMember
}

/** Both of you as characters. They show how each one felt on the chosen day. */
export function CoupleSection({ relationship, you, partner }: CoupleSectionProps) {
  const t = useTranslations('dashboard')
  const format = useFormatter()
  const todayKey = zonedNow(useTimeZone()).dateKey
  const { data: checkins, isLoading } = useCheckinHistory(relationship.id)
  const week = useMemo(() => buildWeek(checkins, you.user_id, todayKey), [checkins, you.user_id, todayKey])
  const [selectedKey, setSelectedKey] = useState(todayKey)
  const today = week[week.length - 1]
  const selected = week.find((day) => day.key === selectedKey) ?? today

  const director = useFluffyDirector()
  const slot = useFluffySlot()
  useEffect(() => {
    if (!isLoading) director?.setFeelings({ pink: facesFor(selected.partner), blue: facesFor(selected.you) })
  }, [director, isLoading, selected])

  const yourName = you.display_name || t('people.you')
  const partnerName = partner.display_name || t('people.partner')
  const days = daysTogether(relationship.started_at, todayKey)
  const longDate = (date: Date) => format.dateTime(date, { weekday: 'long', day: 'numeric', month: 'long', ...UTC })

  return (
    <section className="text-center">
      <div className="mx-auto flex w-max max-w-full items-center gap-3">
        <div className="flex shrink-0 -space-x-2.5">
          <Avatar name={partnerName} url={partner.avatar_url} tone="pink" className="size-9 ring-3 ring-primary" />
          <Avatar name={yourName} url={you.avatar_url} tone="blue" className="size-9 ring-3 ring-primary" />
        </div>
        <p className="min-w-0 truncate text-[16px] font-medium">{t('couple.names', { partner: partnerName, you: yourName })}</p>
      </div>

      <h1 className="mt-4 text-balance text-[clamp(38px,5vw,64px)] font-semibold leading-[1.02] tracking-[-0.045em]">
        {days
          ? t.rich('couple.days', {
              count: days,
              days: format.number(days),
              accent: (chunks) => <span className="text-blush">{chunks}</span>,
            })
          : relationship.name}
      </h1>
      {relationship.started_at && days && (
        <p className="mt-3 text-[15px] text-soft">
          {t('couple.since', {
            date: format.dateTime(parseDateOnly(relationship.started_at), { day: 'numeric', month: 'long', year: 'numeric', ...UTC }),
          })}
        </p>
      )}

      <div aria-live="polite" className="mt-2 grid grid-cols-2 items-center gap-x-6 gap-y-1 lg:grid-cols-[1fr_minmax(0,500px)_1fr]">
        <MoodSummary name={partnerName} tone="pink" checkin={selected.partner} isToday={selected === today} isLoading={isLoading} />
        <div className="relative order-first -mx-2 -mt-10 col-span-2 sm:mx-0 h-[clamp(240px,38svh,340px)] lg:order-none lg:-mt-16 lg:col-span-1 lg:h-[clamp(270px,44svh,420px)]">
          <FluffyPair slotRef={slot.ref} alt={t('couple.alt')} priority className="inset-0">
            {!isLoading && !selected.partner && <Snore who="pink" />}
            {!isLoading && !selected.you && <Snore who="blue" />}
          </FluffyPair>
        </div>
        <MoodSummary name={yourName} tone="blue" checkin={selected.you} isToday={selected === today} isLoading={isLoading} />
      </div>

      <div className="mt-7 lg:mt-4">
        <WeekStrip week={week} selected={selected} onSelect={setSelectedKey} />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <p className="text-[15px] text-soft">{longDate(selected.date)}</p>
          <ButtonLink href="/check-in" variant={today.you || isLoading ? 'quiet' : 'primary'}>
            {t(today.you || isLoading ? 'checkin.open' : 'checkin.start')}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}

/** Floats above a character that is asleep. Only shown next to the live one. */
function Snore({ who }: { who: 'pink' | 'blue' }) {
  const place = who === 'pink' ? 'left-[var(--pink-x)] top-[var(--pink-y)] text-blush' : 'left-[var(--blue-x)] top-[var(--blue-y)] text-mist'
  return (
    <span aria-hidden className={`pointer-events-none absolute z-10 hidden -translate-y-3 font-semibold group-data-live/slot:block ${place}`}>
      {[14, 18, 23].map((size, i) => (
        <span
          key={size}
          style={{ fontSize: size, left: i * 13, top: i * -13, animationDelay: `${i * 0.55}s` }}
          className="absolute leading-none motion-safe:animate-[snooze_3.2s_ease-out_infinite_backwards]"
        >
          z
        </span>
      ))}
    </span>
  )
}
