'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Copy, Loader2 } from 'lucide-react'
import { FluffyPair, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { getRelationshipErrorKey } from '@/features/relationship/errors'
import { useCancelPendingRelationship } from '@/features/relationship/queries'
import { DashboardFrame } from './dashboard-frame'

/** The two characters stand apart and wave until the partner joins. */
export function WaitingForPartner({ name, inviteCode }: { name: string; inviteCode: string }) {
  const t = useTranslations('dashboard.waiting')
  const slot = useFluffySlot()
  const [copied, setCopied] = useState(false)

  useEffect(() => slot.setDistance(1), [slot])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <DashboardFrame>
      <div className="flex flex-col items-center text-center">
        <h1 className="max-w-full text-balance break-words text-[clamp(38px,5vw,64px)] font-semibold leading-[1.02] tracking-[-0.045em]">{name}</h1>
        <p className="mt-4 max-w-[44ch] text-balance text-[16px] leading-[1.55] text-soft">{t('instruction')}</p>
        <div className="relative h-[clamp(210px,38svh,360px)] w-full max-w-[820px]">
          <FluffyPair slotRef={slot.ref} alt={t('imageAlt')} priority className="inset-0" />
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-full bg-surface p-2 pl-7">
          <span className="text-[22px] font-semibold tracking-[0.18em]">{inviteCode}</span>
          <Button
            variant={copied ? 'primary' : 'quiet'}
            size="icon"
            aria-label={t(copied ? 'copied' : 'copy')}
            onClick={() => navigator.clipboard.writeText(inviteCode).then(() => setCopied(true), () => {})}
          >
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          </Button>
        </div>
        <CancelRelationship name={name} />
      </div>
    </DashboardFrame>
  )
}

function CancelRelationship({ name }: { name: string }) {
  const t = useTranslations('dashboard.waiting')
  const te = useTranslations('relationship.errors')
  const tc = useTranslations('common')
  const [isAsking, setIsAsking] = useState(false)
  const cancel = useCancelPendingRelationship()
  return (
    <div className="mt-10 max-w-[46ch] space-y-4 text-[15px] leading-[1.55] text-soft">
      <p>{isAsking ? t('confirmDelete', { name }) : t('wrongPick')}</p>
      {cancel.isError && <Notice tone="error">{te(getRelationshipErrorKey(cancel.error))}</Notice>}
      <div className="flex flex-wrap justify-center gap-2">
        {isAsking ? (
          <>
            <Button variant="quiet" size="sm" onClick={() => setIsAsking(false)} disabled={cancel.isPending}>{tc('cancel')}</Button>
            <Button size="sm" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
              {cancel.isPending && <Loader2 size={16} aria-hidden className="animate-spin" />}
              {t(cancel.isPending ? 'deleting' : 'confirmYes')}
            </Button>
          </>
        ) : (
          <Button variant="quiet" size="sm" onClick={() => setIsAsking(true)}>{t('deleteRelationship')}</Button>
        )}
      </div>
    </div>
  )
}
