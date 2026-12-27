'use client'

import { useTranslations } from 'next-intl'
import { FluffyPair, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { StartLink } from './start-link'

export function ClosingSection() {
  const t = useTranslations('landing.closing')
  const slot = useFluffySlot()
  return (
    <section className="relative h-svh min-h-[580px] overflow-hidden">
      <div className="relative z-10 flex flex-col items-center px-5 pt-[clamp(56px,10svh,104px)] text-center">
        <h2 className="text-balance text-[clamp(42px,6.4vw,84px)] font-semibold leading-[1] tracking-[-0.045em]">{t('title')}</h2>
        <p className="mt-4 max-w-[44ch] text-balance text-[16px] leading-[1.55] text-soft sm:text-[18px]">{t('body')}</p>
        <div className="mt-7">
          <StartLink>{t('cta')}</StartLink>
        </div>
      </div>
      <FluffyPair slotRef={slot.ref} alt={t('alt')} className="inset-x-0 bottom-[8svh] top-[24svh] lg:bottom-8" />
      <footer className="absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-10 px-5 text-center text-[14px] text-faint">
        {t('footer')}
      </footer>
    </section>
  )
}
