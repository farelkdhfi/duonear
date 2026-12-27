'use client'

import { useTranslations } from 'next-intl'
import pout from '@/assets/fluffy/pink-pout.webp'
import { useDebates } from '@/features/debates/queries'
import { LatestItem } from './latest-item'
import { SummaryCard } from './summary-card'

export function LatestDebateCard({ relationshipId }: { relationshipId: string }) {
  const t = useTranslations('dashboard.debates.status')
  const query = useDebates(relationshipId)
  const latest = query.data?.[0] // Newest first.
  return (
    <SummaryCard name="debates" href="/debates" emptyImage={pout} query={query} isEmpty={!latest}>
      {latest && <LatestItem href={`/debates/${latest.id}`} text={latest.title} tag={t(latest.status)} createdAt={latest.created_at} />}
    </SummaryCard>
  )
}
