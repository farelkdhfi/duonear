'use client'

import { useState } from 'react'
import { useTimeZone, useTranslations } from 'next-intl'
import { History } from 'lucide-react'
import { FluffyPair, FluffyProvider, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { useCoat, useFeelings } from '@/components/fluffy/use-feelings'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ButtonLink } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { useSpace } from '@/features/relationship/space'
import { zonedNow } from '@/lib/date'
import { facesFor, MOOD_COATS, MOOD_FACES } from '../mood-faces'
import { useTodayCheckin } from '../queries'
import type { DailyCheckin, Mood } from '../types'
import { useCheckinRealtime } from '../use-checkin-realtime'
import { CheckinForm } from './checkin-form'

export function CheckinScreen() {
  const t = useTranslations('checkins')
  const { relationship, you } = useSpace()
  const date = zonedNow(useTimeZone()).dateKey
  const { data, isLoading, error, refetch } = useTodayCheckin(relationship.id, date)
  useCheckinRealtime({ relationshipId: relationship.id })

  if (isLoading) return <PageLoader />
  return (
    <Page
      title={t('form.title')}
      actions={(
        <ButtonLink href="/check-in/history" variant="quiet">
          <History size={17} aria-hidden />
          {t('history.title')}
        </ButtonLink>
      )}
    >
      {error ? <ErrorState title={t('history.loadError')} onRetry={refetch} /> : (
        <FluffyProvider>
          <CheckinTogether
            date={date}
            yours={data?.find((checkin) => checkin.user_id === you.id) ?? null}
            partners={data?.find((checkin) => checkin.user_id !== you.id) ?? null}
          />
        </FluffyProvider>
      )}
    </Page>
  )
}

/** Your character shows the mood you pick. The other one shows how your partner feels today. */
function CheckinTogether({ date, yours, partners }: { date: string; yours: DailyCheckin | null; partners: DailyCheckin | null }) {
  const t = useTranslations('checkins')
  const { partner } = useSpace()
  const slot = useFluffySlot()
  const [mood, setMood] = useState<Mood>(yours?.mood ?? 'neutral')
  useFeelings(facesFor(partners), MOOD_FACES[mood])
  useCoat('blue', MOOD_COATS[mood])
  return (
    <div className="grid items-center gap-x-10 gap-y-4 lg:grid-cols-[1fr_minmax(0,460px)]">
      <div className="text-center">
        <div className="relative -mt-6 h-[clamp(170px,27svh,260px)] lg:-mt-16 lg:h-[clamp(300px,52svh,480px)]">
          <FluffyPair slotRef={slot.ref} alt={t('form.companions')} priority className="inset-0" />
        </div>
        <p className="mx-auto max-w-[36ch] text-balance text-[15px] text-soft">
          {partners
            ? t('form.partnerMood', { name: partner.name, mood: t(`moods.${partners.mood}`) })
            : t('form.partnerWaiting', { name: partner.name })}
        </p>
      </div>
      <CheckinForm date={date} existing={yours} onMoodChange={setMood} />
    </div>
  )
}
