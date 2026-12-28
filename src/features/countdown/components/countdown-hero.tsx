'use client'

import { useEffect, useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { MapPin, Share2, Trash2 } from 'lucide-react'
import { FluffyPair, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { Button } from '@/components/ui/button'
import { CountdownDigits } from '@/components/ui/countdown-digits'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Tag } from '@/components/ui/tag'
import { ShareDialog } from '@/features/share-template/components/share-dialog'
import { TemplatePicker } from '@/features/share-template/components/template-picker'
import { splitSeconds } from '@/lib/time-left'
import { getDistance } from '../closeness'
import { useDeleteCountdown, useMarkCountdownCompleted } from '../queries'
import type { MeetupCountdown } from '../types'
import { CountdownShareCard } from './countdown-share-card'

const CARD = { width: 360, height: 640 }

/** One countdown. The closer the day, the closer the two characters sit. */
export function CountdownHero({ countdown }: { countdown: MeetupCountdown }) {
  const t = useTranslations('countdown')
  const format = useFormatter()
  const slot = useFluffySlot()
  const [now, setNow] = useState(() => Date.now())
  const [dialog, setDialog] = useState<'share' | 'delete' | null>(null)
  const remove = useDeleteCountdown(countdown.relationship_id)
  const complete = useMarkCountdownCompleted()

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const { setDistance } = slot
  const distance = getDistance(countdown, now)
  useEffect(() => setDistance(distance), [setDistance, distance])

  const date = new Date(countdown.meetup_date)
  const left = splitSeconds((date.getTime() - now) / 1000)
  const hasArrived = date.getTime() <= now
  return (
    <section className="text-center">
      <div className="relative mx-auto -mt-10 h-[clamp(200px,36svh,360px)] max-w-[820px]">
        <FluffyPair slotRef={slot.ref} alt={t('alt')} priority className="inset-0" />
      </div>
      <h2 className="mt-2 text-balance break-words text-[clamp(26px,3.4vw,38px)] font-semibold leading-[1.1] tracking-[-0.035em]">{countdown.title}</h2>

      {hasArrived ? (
        <>
          <p className="mt-3 text-[clamp(30px,5vw,52px)] font-semibold leading-tight tracking-[-0.04em] text-blush">{t('arrived')}</p>
          <Button size="lg" className="mt-6" disabled={complete.isPending} onClick={() => complete.mutate(countdown.id)}>{t('markMet')}</Button>
        </>
      ) : <CountdownDigits left={left} className="mx-auto mt-6" />}

      <p className="mt-7 text-[16px] text-soft">
        <time dateTime={countdown.meetup_date}>
          {format.dateTime(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
        </time>
      </p>
      {(countdown.location || countdown.distance_km !== null) && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {countdown.location && <Tag><MapPin size={14} aria-hidden />{countdown.location}</Tag>}
          {countdown.distance_km !== null && <Tag>{t('distance', { km: format.number(Math.round(countdown.distance_km)) })}</Tag>}
        </div>
      )}
      {countdown.description && <p className="mx-auto mt-4 max-w-[52ch] whitespace-pre-line break-words text-[16px] leading-[1.55]">{countdown.description}</p>}

      <div className="mt-7 flex justify-center gap-2">
        <Button variant="quiet" onClick={() => setDialog('share')}><Share2 size={17} aria-hidden />{t('share.open')}</Button>
        <Button variant="quiet" onClick={() => setDialog('delete')}><Trash2 size={17} aria-hidden />{t('delete.open')}</Button>
      </div>

      <div className="text-left">
        <ShareDialog
          open={dialog === 'share'}
          onClose={() => setDialog(null)}
          title={t('share.title')}
          description={t('share.description')}
          fileName={`duonear-${countdown.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}`}
          text={t('share.text', { days: left.days })}
          {...CARD}
          card={<CountdownShareCard countdown={countdown} left={left} />}
        >
          <TemplatePicker relationshipId={countdown.relationship_id} />
        </ShareDialog>
        <ConfirmDialog
          open={dialog === 'delete'}
          onClose={() => setDialog(null)}
          onConfirm={() => remove.mutate(countdown.id)}
          title={t('delete.title')}
          description={t('delete.description', { title: countdown.title })}
          confirmLabel={t(remove.isPending ? 'delete.pending' : 'delete.confirm')}
          isPending={remove.isPending}
          error={remove.error ? t('delete.failed') : undefined}
        />
      </div>
    </section>
  )
}
