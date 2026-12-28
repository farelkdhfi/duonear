import type { ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import { Tag } from '@/components/ui/tag'
import { getLocalizedQuestion } from '../localization'
import type { ActiveQnaSession, QnaSessionDetail } from '../types'

/** The question that is on the table. A new question slides in like a new card. */
export function QuestionCard({ session, action }: { session: ActiveQnaSession | QnaSessionDetail; action?: ReactNode }) {
  const t = useTranslations('qna.categories')
  const question = getLocalizedQuestion(session, useLocale())
  return (
    <Card key={session.question_text} className="mb-3 flex min-h-[220px] flex-col justify-between gap-8 p-6 motion-safe:animate-deal sm:mb-4 sm:p-9">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <Tag>{t(`${session.category}.name`)}</Tag>
        {action}
      </div>
      <h1 className="max-w-[24ch] text-balance break-words text-[clamp(26px,4vw,42px)] font-semibold leading-[1.15] tracking-[-0.035em]">{question}</h1>
    </Card>
  )
}
