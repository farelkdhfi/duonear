'use client'

import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Share2 } from 'lucide-react'
import { FluffyPair, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { useFeelings } from '@/components/fluffy/use-feelings'
import type { FaceName } from '@/components/fluffy/faces'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Meter } from '@/components/ui/meter'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { useDrawChemistry, useStartDrawSession } from '../queries'
import { ChemistryShare } from './chemistry-share'

const PLAYFUL: FaceName[] = ['cheeky', 'curious', 'giggle', 'wink', 'happy']

export const allWordsSolved = (error: Error | null) => !!error?.message.includes('ALL_WORDS_SOLVED')

export function Lobby() {
  const t = useTranslations('drawGuess')
  const format = useFormatter()
  const { partner, hasPartner } = useSpace()
  const slot = useFluffySlot()
  const { data: chemistry } = useDrawChemistry()
  const start = useStartDrawSession()
  const [isSharing, setIsSharing] = useState(false)
  useFeelings(PLAYFUL, PLAYFUL)

  const total = chemistry?.words_total ?? 0
  const solved = total - (chemistry?.words_remaining ?? 0)
  const isAllSolved = (total > 0 && solved === total) || allWordsSolved(start.error)
  return (
    <Page title={t('title')} description={t('description')}>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card className="flex flex-col p-5 text-center sm:p-8">
          <div className="relative min-h-[clamp(200px,34svh,340px)] flex-1">
            <FluffyPair slotRef={slot.ref} alt={t('alt')} priority className="inset-0" />
          </div>
          <h2 className="mt-4 text-balance text-[clamp(24px,3vw,32px)] font-semibold leading-[1.15] tracking-[-0.035em]">{t('lobby.title')}</h2>
          <p className="mx-auto mt-2 max-w-[46ch] text-[16px] leading-[1.5] text-soft">
            {isAllSolved ? t('allSolved') : hasPartner ? t('lobby.howTo', { name: partner.name }) : t('lobby.needsPartner')}
          </p>
          {!isAllSolved && hasPartner && (
            <Button size="lg" className="mx-auto mt-6" onClick={() => start.mutate()} disabled={start.isPending} aria-busy={start.isPending}>{t('lobby.start')}</Button>
          )}
          {start.error && !isAllSolved && <div className="mt-4"><Notice tone="error">{t('errors.start')}</Notice></div>}
        </Card>
        {chemistry && (
          <div className="grid content-start gap-3 sm:gap-4 lg:content-stretch">
            <Card surface="pink" className="flex flex-col justify-between gap-6 p-6 sm:p-7">
              <div>
                <h2 className="text-[17px] font-semibold">{t('chemistry.title')}</h2>
                <p className="mt-3 text-[64px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-blush">{format.number(chemistry.total_points)}</p>
                <p className="mt-3 text-[15px] leading-[1.5] text-[#e3cdd8]">{t('chemistry.guesses', { count: chemistry.correct_count })}</p>
              </div>
              <Button variant="quiet" className="self-start" onClick={() => setIsSharing(true)}><Share2 size={17} aria-hidden />{t('chemistry.share')}</Button>
            </Card>
            {total > 0 && (
              <Card surface="blue" className="p-6 sm:p-7">
                <h2 className="mb-4 text-[17px] font-semibold">{t('words.title')}</h2>
                <Meter label={t('words.label')} value={solved} max={total} text={t('words.progress', { solved, total })} tone="blue" />
              </Card>
            )}
            <ChemistryShare open={isSharing} onClose={() => setIsSharing(false)} chemistry={chemistry} />
          </div>
        )}
      </div>
    </Page>
  )
}
