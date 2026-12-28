'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { AiMark } from '@/components/ai-wave/ai-mark'
import { AiWave } from '@/components/ai-wave/ai-wave'
import { Button } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import type { AiPersona, DebateMessage } from '../types'
import { PointList } from './point-list'

/** What the AI says in between. */
export function MediatorNote({ message, persona }: { message: DebateMessage; persona: AiPersona }) {
  const t = useTranslations('debates.message')
  const analysis = message.ai_analysis
  return (
    <article className={cardClass('lilac', 'mt-7 p-5 sm:p-7')}>
      <header className="mb-3 flex items-center gap-3">
        <AiMark look={persona} className="w-12" />
        <h2 className="text-[17px] font-semibold text-lilac">{t('mediator')}</h2>
      </header>
      <p className="whitespace-pre-line break-words text-[17px] leading-[1.6]">{analysis?.summary ?? message.content}</p>
      {analysis && (
        <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <PointList title={t('facts')} points={analysis.facts} />
          <PointList title={t('perspectives')} points={analysis.opinions} />
        </div>
      )}
      {analysis?.common_ground && (
        <p className="mt-6 break-words rounded-[24px] bg-white/[0.07] px-5 py-4 text-[16px] leading-[1.55]">
          <span className="mb-1 block text-[14px] font-medium text-lilac">{t('commonGround')}</span>
          {analysis.common_ground}
        </p>
      )}
      <p className="mt-5 text-[14px] text-faint">{t('disclaimer')}</p>
    </article>
  )
}

const RETRY_AFTER_MS = 12_000

export function MediatorThinking({ text, persona, onRetry }: { text: string; persona: AiPersona; onRetry?: () => void }) {
  const t = useTranslations('common')
  const isStuck = useIsStuck(!!onRetry)
  return (
    <div role="status" className="mt-7 flex items-center gap-4">
      <AiWave look={persona} energy={1} className="w-18" />
      <p className="text-[16px] text-lilac">{text}</p>
      {isStuck && <Button variant="quiet" size="sm" onClick={onRetry}>{t('tryAgain')}</Button>}
    </div>
  )
}

function useIsStuck(canRetry: boolean) {
  const [isStuck, setIsStuck] = useState(false)
  useEffect(() => {
    if (!canRetry) return
    const timer = setTimeout(() => setIsStuck(true), RETRY_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setIsStuck(false)
    }
  }, [canRetry])
  return isStuck
}
