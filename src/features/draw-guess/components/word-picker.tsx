'use client'

import { useLocale, useTranslations } from 'next-intl'
import { PageLoader } from '@/components/layout/page-loader'
import { cardClass, type Surface } from '@/components/ui/card'
import { ErrorState } from '@/components/ui/error-state'
import { Notice } from '@/components/ui/notice'
import { Tag } from '@/components/ui/tag'
import { useSpace } from '@/features/relationship/space'
import { useChooseDrawWord, useDrawChoices } from '../queries'
import type { DrawDifficulty } from '../types'

const surfaces: Record<DrawDifficulty, Surface> = { easy: 'blue', medium: 'plain', hard: 'pink' }

export function WordPicker({ roundId }: { roundId: string }) {
  const t = useTranslations('drawGuess')
  const { partner } = useSpace()
  const { data: choices, isLoading, refetch } = useDrawChoices(roundId, true, useLocale())
  const choose = useChooseDrawWord()
  if (isLoading) return <PageLoader />
  if (!choices) return <ErrorState title={t('errors.load')} onRetry={refetch} />
  return (
    <div className="mx-auto max-w-[860px]">
      <h1 className="text-center text-[clamp(30px,5vw,46px)] font-semibold leading-[1.05] tracking-[-0.04em]">{t('picker.title')}</h1>
      <p className="mx-auto mt-3 max-w-[46ch] text-center text-[16px] leading-[1.5] text-soft">{t('picker.description', { name: partner.name })}</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {choices.map((choice) => (
          <button
            key={choice.word_id}
            type="button"
            disabled={choose.isPending}
            onClick={() => choose.mutate({ roundId, wordId: choice.word_id })}
            className={cardClass(surfaces[choice.difficulty], 'flex items-center justify-between gap-4 p-6 text-left transition duration-200 enabled:hover:-translate-y-1 enabled:hover:brightness-125 enabled:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blush disabled:opacity-60 sm:min-h-[200px] sm:flex-col-reverse sm:items-start')}
          >
            <span className="min-w-0 break-words text-[26px] font-semibold leading-tight tracking-[-0.03em]">{choice.word}</span>
            <Tag>{t(`difficulty.${choice.difficulty}`)}</Tag>
          </button>
        ))}
      </div>
      {choose.error && <div className="mt-5"><Notice tone="error">{t('errors.choose')}</Notice></div>}
    </div>
  )
}
