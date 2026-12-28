'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useFormatter, useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import wink from '@/assets/fluffy/blue-wink.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button } from '@/components/ui/button'
import { Card, cardClass } from '@/components/ui/card'
import { ContributionBar } from '@/components/ui/contribution-bar'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Segmented } from '@/components/ui/segmented'
import { Tag } from '@/components/ui/tag'
import { useSpace } from '@/features/relationship/space'
import { useGoalsWithSavingsSummary } from '@/features/savings/queries'
import { percentOf } from '@/features/savings/totals'
import { useSavingsParts } from '@/features/savings/use-savings-parts'
import { parseDateOnly, UTC } from '@/lib/date'
import { useRupiah } from '@/lib/use-rupiah'
import { GoalFormDialog } from './goal-form-dialog'

const ONE_MILLION = 1_000_000
const filters = ['all', 'newest', 'under', 'over'] as const
type Filter = (typeof filters)[number]

export function GoalsScreen() {
  const t = useTranslations('goals')
  const { relationship } = useSpace()
  const { rupiah, rupiahCompact } = useRupiah()
  const partsOf = useSavingsParts()
  const { data = [], isLoading, error, refetch } = useGoalsWithSavingsSummary(relationship.id)
  const [filter, setFilter] = useState<Filter>('all')
  const [isCreating, setIsCreating] = useState(false)

  if (isLoading) return <PageLoader />

  const goals = data.map((goal) => ({ ...goal, ...partsOf(goal.savings) }))
  const all = partsOf(data.flatMap((goal) => goal.savings ?? []))
  const shown = goals.filter(({ total }) => filter === 'under' ? total < ONE_MILLION : filter === 'over' ? total >= ONE_MILLION : true)
  if (filter === 'newest') shown.sort((a, b) => b.created_at.localeCompare(a.created_at))
  const add = () => setIsCreating(true)

  return (
    <Page
      title={t('page.title')}
      description={t('page.description')}
      actions={data.length > 0 && <Button onClick={add}><Plus size={18} aria-hidden />{t('page.create')}</Button>}
    >
      {error ? <ErrorState title={t('page.loadError')} onRetry={refetch} />
        : data.length === 0 ? <EmptyState stacked image={wink} title={t('empty.title')} description={t('empty.description')} action={<Button onClick={add}>{t('page.create')}</Button>} />
        : (
          <div className="space-y-6">
            <Card surface="blue" className="flex items-end justify-between gap-6 overflow-hidden p-6 sm:p-8">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] text-soft">{t('summary.label')}</p>
                <p className="mb-5 mt-1 break-words text-[clamp(36px,5.5vw,64px)] font-semibold leading-none tracking-[-0.045em] tabular-nums">{rupiah(all.total)}</p>
                <ContributionBar parts={all.parts} max={all.total} />
              </div>
              <Image src={wink} alt="" sizes="176px" className="-mb-8 hidden h-auto w-40 shrink-0 select-none sm:block" />
            </Card>
            {data.length > 2 && (
              <Segmented
                label={t('list.filterLabel')}
                value={filter}
                onChange={setFilter}
                options={filters.map((value) => ({ value, label: t(`list.filters.${value}`, { amount: rupiahCompact(ONE_MILLION) }) }))}
              />
            )}
            {shown.length === 0 && <p className="py-8 text-center text-[16px] text-soft">{t('list.noMatch')}</p>}
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((goal) => <li key={goal.id}><GoalCard goal={goal} /></li>)}
            </ul>
          </div>
        )}
      <GoalFormDialog open={isCreating} onClose={() => setIsCreating(false)} />
    </Page>
  )
}

type GoalWithParts = NonNullable<ReturnType<typeof useGoalsWithSavingsSummary>['data']>[number] & ReturnType<ReturnType<typeof useSavingsParts>>

function GoalCard({ goal }: { goal: GoalWithParts }) {
  const t = useTranslations('goals')
  const format = useFormatter()
  const { rupiah } = useRupiah()
  return (
    <Link href={`/goals/${goal.id}`} className={cardClass('plain', 'flex h-full min-h-[210px] flex-col p-6 transition duration-200 hover:bg-[#232226] focus-visible:outline-2 focus-visible:outline-blush active:scale-[0.99]')}>
      <span className="mb-3 flex flex-wrap items-center gap-2">
        <Tag>{t(`categories.${goal.category}`)}</Tag>
        {goal.deadline && <span className="text-[14px] text-soft">{format.dateTime(parseDateOnly(goal.deadline), { day: 'numeric', month: 'short', year: 'numeric', ...UTC })}</span>}
      </span>
      <h2 className="line-clamp-2 break-words text-[20px] font-semibold leading-snug tracking-[-0.02em]">{goal.title}</h2>
      <span className="mb-3 mt-auto flex items-baseline justify-between gap-3 pt-5">
        <span className="min-w-0 truncate text-[17px] font-medium tabular-nums">{rupiah(goal.total)}</span>
        <span className="shrink-0 text-[15px] text-soft tabular-nums">
          {goal.target_amount ? `${percentOf(goal.total, goal.target_amount)}%` : t('card.noTarget')}
        </span>
      </span>
      <ContributionBar parts={goal.parts} max={goal.target_amount ?? 0} showLegend={false} />
    </Link>
  )
}
