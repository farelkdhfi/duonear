'use client'

import Image from 'next/image'
import { useFormatter, useTranslations } from 'next-intl'
import blueCurious from '@/assets/fluffy/blue-curious.webp'
import blueLaugh from '@/assets/fluffy/blue-laugh.webp'
import pinkGiggle from '@/assets/fluffy/pink-giggle.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErrorState } from '@/components/ui/error-state'
import { Tag } from '@/components/ui/tag'
import { useMySubscription } from '../queries'
import { getActivePlanType, getDaysUntilExpiry, isNearingExpiry, isOnTrial, planLabels } from '../utils'
import { FeatureList } from './feature-list'
import { TrialButton } from './trial-button'

export const planLooks = {
  free: { image: blueCurious, surface: 'plain' },
  plus: { image: pinkGiggle, surface: 'pink' },
  pro: { image: blueLaugh, surface: 'blue' },
} as const

export function SubscriptionScreen() {
  const t = useTranslations('subscription')
  const format = useFormatter()
  const { data: subscription = null, isLoading, error, refetch } = useMySubscription()
  if (isLoading) return <PageLoader />
  const plan = getActivePlanType(subscription)
  const isTrial = plan !== 'free' && isOnTrial(subscription)
  const isEnding = plan !== 'free' && isNearingExpiry(subscription)
  const daysLeft = getDaysUntilExpiry(subscription) ?? 0
  const endsAt = isTrial ? subscription?.trial_ends_at : subscription?.current_period_end
  const { image, surface } = planLooks[plan]
  return (
    <Page title={t('title')} description={t('description')}>
      {error ? <ErrorState title={t('loadError')} onRetry={refetch} /> : (
        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-2">
          <div className="grid gap-3 sm:gap-4">
            <Card surface={surface} className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-center gap-3 text-[40px] font-semibold leading-none tracking-[-0.045em]">
                    {planLabels[plan]}
                    {isTrial && <Tag tone="warning">{t('trial.label')}</Tag>}
                  </h2>
                  <p className="mt-3 text-[16px] leading-[1.5] text-soft">{t(`plans.${plan}`)}</p>
                </div>
                <Image src={image} alt="" sizes="128px" draggable={false} className="-mr-1 -mt-1 h-auto w-24 shrink-0 select-none sm:w-32" />
              </div>
              {plan !== 'free' && endsAt && (
                <p className={`mt-5 text-[16px] font-medium ${isEnding ? 'text-[#f5cf8e]' : ''}`}>
                  {isEnding ? (daysLeft === 0 ? t('endsToday') : t('endsIn', { days: daysLeft })) : t('endsOn', { date: format.dateTime(new Date(endsAt), { day: 'numeric', month: 'long', year: 'numeric' }) })}
                </p>
              )}
              <ButtonLink href="/subscription/plan" className="mt-6">{t(plan === 'free' ? 'seePlans' : 'extend')}</ButtonLink>
            </Card>
            {plan === 'free' && subscription && (
              <Card className="p-6 sm:p-8">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t(subscription.has_used_trial ? 'trial.usedTitle' : 'trial.title')}</h2>
                <p className="mt-1.5 text-[16px] leading-[1.5] text-soft">{t(subscription.has_used_trial ? 'trial.usedDescription' : 'trial.description')}</p>
                {!subscription.has_used_trial && <TrialButton className="mt-5 sm:w-max" />}
              </Card>
            )}
          </div>
          <Card className="px-6 pb-4 pt-6 sm:px-8 sm:pt-8">
            <h2 className="mb-2 text-[20px] font-semibold tracking-[-0.02em]">{t('featuresTitle')}</h2>
            <FeatureList plan={plan} />
          </Card>
        </div>
      )}
    </Page>
  )
}
