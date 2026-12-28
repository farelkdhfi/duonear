'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFormatter, useTranslations } from 'next-intl'
import { CalendarDays, Pencil, PiggyBank, Trash2 } from 'lucide-react'
import pout from '@/assets/fluffy/pink-pout.webp'
import { Page, PageFrame } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checklist } from '@/components/ui/checklist'
import { ContributionBar } from '@/components/ui/contribution-bar'
import { ConfirmDialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Tag } from '@/components/ui/tag'
import { useGoalSavings } from '@/features/savings/queries'
import { percentOf } from '@/features/savings/totals'
import { useSavingsRealtime } from '@/features/savings/use-savings-realtime'
import { useSavingsParts } from '@/features/savings/use-savings-parts'
import { parseDateOnly, UTC } from '@/lib/date'
import { useRupiah } from '@/lib/use-rupiah'
import { useChecklist, useCreateChecklistItem, useDeleteChecklistItem, useToggleChecklistItem } from '../checklist-queries'
import { getGoalErrorKey } from '../errors'
import { useDeleteGoal, useGoal } from '../queries'
import type { Goal } from '../types'
import { GoalFormDialog } from './goal-form-dialog'
import { SavingDialog } from './saving-dialog'
import { SavingsList } from './savings-list'

export function GoalScreen({ goalId }: { goalId: string }) {
  const t = useTranslations('goals.detail')
  const te = useTranslations('goals.errors')
  const { data: goal, isLoading, error } = useGoal(goalId)
  if (isLoading) return <PageLoader />
  if (error || !goal) {
    return (
      <PageFrame>
        <EmptyState
          stacked
          image={pout}
          title={t('notFoundTitle')}
          description={error ? te(getGoalErrorKey(error)) : t('notFoundDescription')}
          action={<ButtonLink href="/goals">{t('backToGoals')}</ButtonLink>}
        />
      </PageFrame>
    )
  }
  return <GoalView goal={goal} />
}

function GoalView({ goal }: { goal: Goal }) {
  const t = useTranslations('goals')
  const te = useTranslations('goals.errors')
  const router = useRouter()
  const format = useFormatter()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const remove = useDeleteGoal(goal.relationship_id)
  useSavingsRealtime({ goalId: goal.id })
  return (
    <Page
      title={goal.title}
      description={goal.description}
      back={{ href: '/goals', label: t('detail.backToGoals') }}
      actions={(
        <>
          <Button variant="quiet" onClick={() => setDialog('edit')}><Pencil size={16} aria-hidden />{t('detail.edit')}</Button>
          <Button variant="quiet" size="icon" className="!size-11" aria-label={t('detail.deleteGoal')} onClick={() => setDialog('delete')}><Trash2 size={17} aria-hidden /></Button>
        </>
      )}
    >
      <div className="-mt-2 mb-6 flex flex-wrap gap-2">
        <Tag>{t(`categories.${goal.category}`)}</Tag>
        {goal.deadline && (
          <Tag>
            <CalendarDays size={14} aria-hidden />
            {format.dateTime(parseDateOnly(goal.deadline), { day: 'numeric', month: 'long', year: 'numeric', ...UTC })}
          </Tag>
        )}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Progress goal={goal} />
          <Steps goalId={goal.id} />
        </div>
        <SavingsList goalId={goal.id} />
      </div>
      <GoalFormDialog open={dialog === 'edit'} onClose={() => setDialog(null)} goal={goal} />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        onConfirm={() => remove.mutate(goal.id, { onSuccess: () => router.push('/goals') })}
        title={t('detail.deleteTitle')}
        description={t('detail.deleteWarning', { title: goal.title })}
        confirmLabel={t(remove.isPending ? 'detail.deleting' : 'detail.deleteConfirm')}
        isPending={remove.isPending}
        error={remove.error ? te(getGoalErrorKey(remove.error)) : undefined}
      />
    </Page>
  )
}

function Progress({ goal }: { goal: Goal }) {
  const t = useTranslations('savings.progress')
  const { rupiah } = useRupiah()
  const partsOf = useSavingsParts()
  const { data: savings, isLoading } = useGoalSavings(goal.id)
  const [isSaving, setIsSaving] = useState(false)
  const { total, parts } = partsOf(savings)
  const target = goal.target_amount
  return (
    <Card surface="blue" className="p-6 sm:p-8">
      {isLoading ? <Skeleton className="h-14 w-2/3" /> : (
        <>
          <div className="flex items-end justify-between gap-4">
            <p className="min-w-0 break-words text-[clamp(34px,5vw,56px)] font-semibold leading-none tracking-[-0.045em] tabular-nums">{rupiah(total)}</p>
            {target !== null && <p className="shrink-0 text-[22px] font-semibold text-mist tabular-nums">{percentOf(total, target)}%</p>}
          </div>
          <p className="mb-5 mt-3 text-[16px] text-soft">
            {target === null ? t('noTarget')
              : total >= target ? t('completed', { amount: rupiah(target) })
              : t('remaining', { amount: rupiah(target - total), target: rupiah(target) })}
          </p>
          <ContributionBar parts={parts} max={target ?? 0} />
        </>
      )}
      <Button size="lg" className="mt-7 w-full sm:w-auto" onClick={() => setIsSaving(true)}>
        <PiggyBank size={19} aria-hidden />
        {t('add')}
      </Button>
      <SavingDialog open={isSaving} onClose={() => setIsSaving(false)} goalId={goal.id} />
    </Card>
  )
}

function Steps({ goalId }: { goalId: string }) {
  const t = useTranslations('goals.checklist')
  const { data: items = [], isLoading } = useChecklist(goalId)
  const create = useCreateChecklistItem()
  const toggle = useToggleChecklistItem()
  const remove = useDeleteChecklistItem()
  const done = items.filter((item) => item.is_completed).length
  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('title')}</h2>
        {items.length > 0 && <span className="text-[15px] text-soft tabular-nums">{done}/{items.length}</span>}
      </div>
      {!isLoading && items.length === 0 && <p className="mb-4 text-[15px] leading-[1.5] text-soft">{t('empty')}</p>}
      <Checklist
        items={items.map((item) => ({ id: item.id, text: item.title, done: item.is_completed }))}
        isBusy={toggle.isPending || remove.isPending}
        onToggle={(item) => toggle.mutate({ id: item.id, isCompleted: !item.done })}
        onDelete={(id) => remove.mutate(id)}
        onAdd={(title) => create.mutate({ goalId, title })}
      />
    </Card>
  )
}
