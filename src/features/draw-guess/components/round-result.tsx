'use client'

import { useEffect, useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import type { FaceName } from '@/components/fluffy/faces'
import { FluffyPair, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { useFeelings } from '@/components/fluffy/use-feelings'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { useDrawChemistry, useEndDrawSession, useNextDrawRound } from '../queries'
import type { DrawRound } from '../types'
import { ChemistryShare } from './chemistry-share'
import { allWordsSolved } from './lobby'

const CHEER: FaceName[] = ['laugh', 'happy', 'giggle']
const AWW: FaceName[] = ['pout', 'plead', 'sigh']
const APART = 0.5

/** How the round ended. The two cuddle up after a right guess and drift apart when time ran out. */
export function RoundResult({ round }: { round: DrawRound }) {
  const t = useTranslations('drawGuess')
  const format = useFormatter()
  const { you, partner, personOf } = useSpace()
  const { data: chemistry, refetch } = useDrawChemistry()
  const next = useNextDrawRound()
  const end = useEndDrawSession()
  const [isSharing, setIsSharing] = useState(false)

  const isGuessed = round.status === 'guessed'
  const mood = isGuessed ? CHEER : AWW
  useFeelings(mood, mood)
  const { ref, setDistance } = useFluffySlot()
  useEffect(() => setDistance(isGuessed ? 0 : APART), [setDistance, isGuessed])
  // The points of this round are added on the server.
  useEffect(() => void refetch(), [refetch, round.round_id])

  const isAllSolved = allWordsSolved(next.error)
  const isBusy = next.isPending || end.isPending
  return (
    <Card className="p-5 text-center motion-safe:animate-deal sm:p-7">
      <div className="relative mx-auto h-44 lg:h-48"><FluffyPair slotRef={ref} alt={t('alt')} priority className="inset-0" /></div>
      <h1 className="mt-3 text-balance break-words text-[26px] font-semibold leading-[1.15] tracking-[-0.035em]">
        {isGuessed ? t('result.guessed', { name: personOf(round.guessed_by).name }) : t('result.timeout')}
      </h1>
      <p className="mt-2 break-words text-[17px] text-soft">{t.rich('result.answer', { word: round.secret_word ?? '', b: (word) => <b className="font-semibold text-white">{word}</b> })}</p>
      {isGuessed && chemistry && <p className="mt-4 text-[16px] font-medium text-blush">{t('result.points', { total: format.number(chemistry.total_points) })}</p>}
      <div className="mt-6 grid gap-2">
        {isAllSolved ? <Notice tone="info">{t('allSolved')}</Notice> : (
          <Button size="lg" onClick={() => next.mutate(round.session_id)} disabled={isBusy} aria-busy={next.isPending}>{t('result.next', { name: round.is_drawer ? partner.name : you.name })}</Button>
        )}
        {isGuessed && chemistry && <Button variant="quiet" onClick={() => setIsSharing(true)}>{t('chemistry.share')}</Button>}
        <Button variant="quiet" onClick={() => end.mutate()} disabled={isBusy} aria-busy={end.isPending}>{t('result.end')}</Button>
      </div>
      {((next.error && !isAllSolved) || end.error) && <div className="mt-4"><Notice tone="error">{t('errors.next')}</Notice></div>}
      {chemistry && <ChemistryShare open={isSharing} onClose={() => setIsSharing(false)} chemistry={chemistry} />}
    </Card>
  )
}
