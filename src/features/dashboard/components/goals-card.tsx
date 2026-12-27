'use client'

import { useTranslations } from 'next-intl'
import wink from '@/assets/fluffy/blue-wink.webp'
import { Meter } from '@/components/ui/meter'
import { useGoalsWithSavingsSummary } from '@/features/savings/queries'
import { useRupiah } from '@/lib/use-rupiah'
import { SummaryCard } from './summary-card'

const MAX_GOALS = 3

export function GoalsCard({ relationshipId }: { relationshipId: string }) {
  const t = useTranslations('dashboard.goals')
  const { rupiahCompact } = useRupiah()
  const query = useGoalsWithSavingsSummary(relationshipId)
  const goals = (query.data ?? []).map((goal) => ({
    ...goal,
    saved: goal.savings.reduce((sum, saving) => sum + saving.amount, 0),
  }))
  const total = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const withTarget = goals.filter((goal) => goal.target_amount).slice(0, MAX_GOALS)
  return (
    <SummaryCard name="goals" href="/goals" surface="blue" emptyImage={wink} query={query} isEmpty={goals.length === 0}>
      <p className="text-[36px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{rupiahCompact(total)}</p>
      <p className="mt-2 text-[15px] text-soft">{t('saved', { count: goals.length })}</p>
      <div className="mt-auto space-y-4 pt-6">
        {withTarget.map((goal) => (
          <Meter
            key={goal.id}
            label={goal.title}
            value={goal.saved}
            max={goal.target_amount ?? 0}
            text={`${Math.min(100, Math.round((goal.saved / (goal.target_amount ?? 1)) * 100))}%`}
            tone="blue"
          />
        ))}
      </div>
    </SummaryCard>
  )
}
