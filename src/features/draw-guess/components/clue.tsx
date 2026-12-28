'use client'

import { useEffect } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import { useDrawClue } from '../queries'

/** One box per letter. A letter appears when the server gives it away. */
export function Clue({ roundId }: { roundId: string }) {
  const t = useTranslations('drawGuess.clue')
  const { data: clue, refetch } = useDrawClue(roundId, true, useLocale())
  const nextHint = clue?.next_hint_in_ms
  useEffect(() => {
    if (nextHint == null) return
    const timer = setTimeout(() => refetch(), nextHint + 300)
    return () => clearTimeout(timer)
  }, [nextHint, clue?.hint_level, refetch])
  if (!clue) return null
  return (
    <Card className="p-5">
      <h2 className="text-[17px] font-semibold">{t('title')}</h2>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {clue.pattern.split(' ').map((word, wordIndex) => (
          <span key={wordIndex} className="flex flex-wrap gap-1.5">
            {[...word].map((letter, index) => (
              <span key={index} className={`grid h-11 w-9 place-items-center rounded-[12px] text-[19px] font-semibold uppercase ${letter === '_' ? 'bg-white/[0.07]' : 'bg-mist text-ink motion-safe:animate-pop'}`}>
                {letter === '_' ? <span className="sr-only">{t('hidden')}</span> : letter}
              </span>
            ))}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-soft">{t(nextHint != null ? 'more' : 'all')}</p>
    </Card>
  )
}
