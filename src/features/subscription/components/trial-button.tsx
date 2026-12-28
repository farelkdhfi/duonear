'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { useStartTrialManual } from '../queries'

export function TrialButton({ variant = 'quiet', className = '' }: { variant?: 'primary' | 'quiet'; className?: string }) {
  const t = useTranslations('subscription.trial')
  const { mutate, isPending, error } = useStartTrialManual()
  return (
    <div className={className}>
      <Button variant={variant} className="w-full" onClick={() => mutate()} disabled={isPending} aria-busy={isPending}>{t(isPending ? 'starting' : 'start')}</Button>
      {error && <div className="mt-3"><Notice tone="error">{t(error.message.includes('Trial sudah pernah digunakan') ? 'errorUsed' : 'errorUnknown')}</Notice></div>}
    </div>
  )
}
