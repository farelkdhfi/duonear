'use client'

import { useTranslations } from 'next-intl'
import { Button, ButtonLink } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getQnaErrorKey } from '../errors'
import { useStartNewQna } from '../queries'
import type { QnaSessionDetail } from '../types'
import { BothAnswers } from './answer-card'
import { QuestionCard } from './question-card'

/** Both answers come into focus at the same moment. */
export function Reveal({ session }: { session: QnaSessionDetail }) {
  const t = useTranslations('qna')
  const { you, partner } = useSpace()
  const next = useStartNewQna()
  return (
    <>
      <QuestionCard session={session} />
      <BothAnswers session={session} you={you} partner={partner} className="motion-safe:animate-unveil" />
      {next.error && <div className="mt-4"><Notice tone="error">{t(`errors.${getQnaErrorKey(next.error)}`)}</Notice></div>}
      <div className="mt-6 flex flex-wrap gap-2 max-sm:*:flex-1">
        <Button onClick={() => next.mutate(session.category)} disabled={next.isPending} aria-busy={next.isPending}>{t('reveal.newQuestion')}</Button>
        <ButtonLink href="/qna" variant="quiet">{t('session.backCta')}</ButtonLink>
      </div>
    </>
  )
}
