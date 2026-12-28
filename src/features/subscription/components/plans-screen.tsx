'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Tag } from '@/components/ui/tag'
import CheckoutPanel from '@/features/payments/components/checkout-panel'
import type { PaidPlan } from '@/features/payments/types'
import { useRupiah } from '@/lib/use-rupiah'
import { planIds, PRICES } from '../plans'
import { useMySubscription } from '../queries'
import type { SubscriptionPlanType } from '../types'
import { getActivePlanType, planLabels } from '../utils'
import { FeatureList } from './feature-list'
import { planLooks } from './subscription-screen'
import { TrialButton } from './trial-button'

export function PlansScreen() {
  const t = useTranslations('subscription')
  const router = useRouter()
  const { data: subscription, isLoading } = useMySubscription()
  const [paying, setPaying] = useState<PaidPlan | null>(null)
  const current = isLoading ? null : getActivePlanType(subscription ?? null)
  const canTry = !isLoading && subscription?.has_used_trial === false && current === 'free'
  const close = () => setPaying(null)
  return (
    <Page back={{ href: '/subscription', label: t('title') }} title={t('choose.title')} description={t('choose.description')}>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        {planIds.map((plan) => (
          <PlanCard key={plan} plan={plan} isCurrent={plan === current}>
            {plan !== 'free' && <Button size="lg" className="w-full" onClick={() => setPaying(plan)}>{t('choose.pick', { plan: planLabels[plan] })}</Button>}
            {plan === 'plus' && canTry && <TrialButton className="mt-2" />}
          </PlanCard>
        ))}
      </div>
      <Dialog open={paying !== null} onClose={close} title={t('choose.checkout')} size="sm">
        {paying && <CheckoutPanel plan={paying} onBack={close} onClose={() => router.push('/subscription')} />}
      </Dialog>
    </Page>
  )
}

function PlanCard({ plan, isCurrent, children }: { plan: SubscriptionPlanType; isCurrent: boolean; children: React.ReactNode }) {
  const t = useTranslations('subscription')
  const { rupiah } = useRupiah()
  const { now, before } = PRICES[plan]
  const { image, surface } = planLooks[plan]
  return (
    <section className={cardClass(surface, 'flex flex-col p-6 sm:p-7')}>
      <div className="flex min-h-[84px] items-start justify-between gap-3">
        <h2 className="flex min-h-9 flex-wrap items-center gap-2.5 text-[28px] font-semibold leading-none tracking-[-0.035em]">
          {planLabels[plan]}
          {isCurrent && <Tag>{t('choose.current')}</Tag>}
        </h2>
        <Image src={image} alt="" sizes="96px" draggable={false} className="-mr-1 -mt-1 h-auto w-20 shrink-0 select-none" />
      </div>
      <p className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{rupiah(now)}</p>
      <p className="mt-2 min-h-5 text-[14px] lg:max-xl:min-h-9 leading-tight text-soft">
        {before ? t.rich('choose.price', { before: rupiah(before), s: (chunks) => <s>{chunks}</s> }) : t('choose.free')}
      </p>
      <div className="mb-6 mt-5"><FeatureList plan={plan} /></div>
      <div className="mt-auto">{children}</div>
    </section>
  )
}
