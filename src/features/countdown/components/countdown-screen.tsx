'use client'

import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Heart, Plus } from 'lucide-react'
import hello from '@/assets/fluffy/pink-hello.webp'
import { FluffyProvider } from '@/components/fluffy/fluffy-stage'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Segmented } from '@/components/ui/segmented'
import { useSpace } from '@/features/relationship/space'
import { UpgradeDialog } from '@/features/subscription/components/upgrade-dialog'
import { useMySubscription } from '@/features/subscription/queries'
import { useCountdowns } from '../queries'
import { CountdownFormDialog } from './countdown-form-dialog'
import { CountdownHero } from './countdown-hero'

const FREE_COUNTDOWNS = 1

export function CountdownScreen() {
  const t = useTranslations('countdown')
  const format = useFormatter()
  const { relationship } = useSpace()
  const { data: subscription } = useMySubscription()
  const { data = [], isLoading, error, refetch } = useCountdowns(relationship.id)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'create' | 'limit' | null>(null)

  // The nearest day comes first.
  const active = data.filter((countdown) => !countdown.is_completed)
  const met = data.filter((countdown) => countdown.is_completed).reverse()
  const current = active.find((countdown) => countdown.id === selectedId) ?? active[0]
  const max = subscription ? subscription.max_active_countdowns : FREE_COUNTDOWNS
  const isLimitReached = max !== null && active.length >= max
  const add = () => setDialog(isLimitReached ? 'limit' : 'create')

  if (isLoading) return <PageLoader />
  return (
    <Page
      title={t('title')}
      description={t('description')}
      actions={data.length > 0 && <Button onClick={add}><Plus size={18} aria-hidden />{t('create')}</Button>}
    >
      {error ? <ErrorState title={t('loadError')} onRetry={refetch} /> : (
        <div className="space-y-10">
          {active.length > 1 && (
            <Segmented
              label={t('choose')}
              value={current.id}
              options={active.map(({ id, title }) => ({ value: id, label: title }))}
              onChange={setSelectedId}
            />
          )}
          {current ? (
            <FluffyProvider><CountdownHero key={current.id} countdown={current} /></FluffyProvider>
          ) : (
            <EmptyState stacked image={hello} title={t('emptyTitle')} description={t('emptyDescription')} action={<Button onClick={add}>{t('create')}</Button>} />
          )}
          {met.length > 0 && (
            <section>
              <h2 className="mb-4 text-[22px] font-semibold tracking-[-0.02em]">{t('met')}</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {met.map((countdown) => (
                  <li key={countdown.id}>
                    <Card className="flex h-full items-start gap-4 !rounded-[28px] p-5">
                      <Heart size={20} aria-hidden className="mt-1 shrink-0 fill-blush text-blush" />
                      <div className="min-w-0">
                        <h3 className="break-words text-[17px] font-medium leading-snug">{countdown.title}</h3>
                        <p className="mt-1 text-[14px] text-soft">
                          {[format.dateTime(new Date(countdown.meetup_date), { day: 'numeric', month: 'long', year: 'numeric' }), countdown.location].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      <CountdownFormDialog open={dialog === 'create'} onClose={() => setDialog(null)} onCreated={setSelectedId} />
      <UpgradeDialog open={dialog === 'limit'} onClose={() => setDialog(null)} title={t('limitTitle')} description={t('limitDescription', { max: max ?? 0 })} />
    </Page>
  )
}
