'use client'

import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedQuestion } from '@/features/qna/localization'
import { useQnaHistory } from '@/features/qna/queries'
import { LatestItem } from './latest-item'
import { SummaryCard } from './summary-card'

export default function LatestQnaCard() {
  const locale = useLocale()
  const t = useTranslations('qna.categories')
  const query = useQnaHistory()
  const latest = query.data?.[0] // Newest first.
  return (
    <SummaryCard name="qna" href="/qna" emptyObject="bubbles" query={query} isEmpty={!latest}>
      {latest && (
        <LatestItem href="/qna" text={getLocalizedQuestion(latest, locale)} tag={t(`${latest.category}.name`)} createdAt={latest.created_at} />
      )}
    </SummaryCard>
  )
}
