'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button, ButtonLink } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useMarkExpiryWarningShown, useMySubscription } from '../queries'
import { useHydrated } from '@/lib/use-hydrated'
import { getDaysUntilExpiry, shouldShowExpiryWarning } from '../utils'

/** Says once that a plan is about to end. */
export function ExpiryWarningModal() {
  const t = useTranslations('subscription')
  const { data: subscription } = useMySubscription()
  const { mutate: markShown } = useMarkExpiryWarningShown()
  const [isDismissed, setIsDismissed] = useState(false)
  const isHydrated = useHydrated()
  if (!isHydrated || !subscription) return null

  const daysLeft = getDaysUntilExpiry(subscription) ?? 0
  const dismiss = () => {
    markShown()
    setIsDismissed(true)
  }
  return (
    <Dialog
      open={!isDismissed && shouldShowExpiryWarning(subscription)}
      onClose={dismiss}
      size="sm"
      title={t(subscription.status === 'trialing' ? 'ending.trial' : 'ending.plan')}
      description={`${daysLeft === 0 ? t('endsToday') : t('endsIn', { days: daysLeft })} ${t('ending.after')}`}
      footer={(
        <>
          <Button variant="quiet" onClick={dismiss}>{t('ending.later')}</Button>
          <ButtonLink href="/subscription/plan" onClick={dismiss}>{t('extend')}</ButtonLink>
        </>
      )}
    />
  )
}
