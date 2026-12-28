'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { Plus, Trash2 } from 'lucide-react'
import duo from '@/assets/fluffy/duo.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Segmented } from '@/components/ui/segmented'
import { useSpace } from '@/features/relationship/space'
import { UpgradeDialog } from '@/features/subscription/components/upgrade-dialog'
import { useDebateRoomsCreatedThisMonth, useMySubscription } from '@/features/subscription/queries'
import { isSameZonedDay } from '@/lib/date'
import { getDebateErrorKey } from '../errors'
import { useDebates, useDeleteDebate } from '../queries'
import type { Debate } from '../types'
import { CreateDebateDialog } from './create-debate-dialog'
import { MediatorImage } from '@/components/fluffy/mediator-image'
import { StatusTag } from './status-tag'

const PAGE_SIZE = 12
const FREE_ROOMS = 3
const filters = ['all', 'today', 'in_progress', 'resolved'] as const
type Filter = (typeof filters)[number]

const isOpen = (debate: Debate) => debate.status === 'active' || debate.status === 'pending_verdict'

export function DebatesScreen() {
  const t = useTranslations('debates')
  const timeZone = useTimeZone()
  const { relationship } = useSpace()
  const { data: debates = [], isLoading, error, refetch } = useDebates(relationship.id)
  const { data: subscription } = useMySubscription()
  const { data: rooms } = useDebateRoomsCreatedThisMonth(relationship.id)
  const [filter, setFilter] = useState<Filter>('all')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [dialog, setDialog] = useState<'create' | 'upgrade' | null>(null)
  if (isLoading) return <PageLoader />

  const used = rooms ?? 0
  const max = subscription ? subscription.max_debate_rooms_per_month : FREE_ROOMS // Null means no limit.
  const matches: Record<Filter, (debate: Debate) => boolean> = {
    all: () => true,
    today: (debate) => isSameZonedDay(debate.created_at, new Date().toISOString(), timeZone),
    in_progress: isOpen,
    resolved: (debate) => !isOpen(debate),
  }
  const shown = debates.filter(matches[filter])
  const close = () => setDialog(null)
  const create = <Button onClick={() => setDialog(max !== null && used >= max ? 'upgrade' : 'create')}><Plus size={18} aria-hidden />{t('list.create')}</Button>
  return (
    <Page
      title={t('page.title')}
      description={<>{t('page.subtitle')}{max !== null && <span className="mt-1 block text-[15px] text-faint">{t('list.usage', { used, max })}</span>}</>}
      actions={debates.length > 0 && create}
    >
      {error ? <ErrorState title={t(`errors.${getDebateErrorKey(error)}`)} onRetry={refetch} />
        : debates.length === 0 ? <EmptyState stacked image={duo} title={t('list.empty.all.title')} description={t('list.empty.all.description')} action={create} />
        : (
          <>
            <Segmented
              label={t('list.filterLabel')}
              value={filter}
              onChange={(next) => { setFilter(next); setLimit(PAGE_SIZE) }}
              options={filters.map((value) => ({ value, label: t(`list.filters.${value}`) }))}
              className="mb-5"
            />
            {shown.length === 0 && <p className="py-8 text-[16px] text-soft">{t(`list.empty.${filter}.title`)}</p>}
            <ul className="grid gap-3 sm:gap-4 lg:grid-cols-2">
              {shown.slice(0, limit).map((debate) => <DebateCard key={debate.id} debate={debate} />)}
            </ul>
            {shown.length > limit && <Button variant="quiet" className="mx-auto mt-6 !flex" onClick={() => setLimit(limit + PAGE_SIZE)}>{t('list.more')}</Button>}
          </>
        )}
      <CreateDebateDialog key={dialog} open={dialog === 'create'} onClose={close} />
      <UpgradeDialog open={dialog === 'upgrade'} onClose={close} title={t('list.limitTitle')} description={t('errors.roomLimitReached', { max: max ?? 0 })} />
    </Page>
  )
}

function DebateCard({ debate }: { debate: Debate }) {
  const t = useTranslations('debates')
  const format = useFormatter()
  const { relationship } = useSpace()
  const remove = useDeleteDebate(relationship.id)
  const [isDeleting, setIsDeleting] = useState(false)
  const date = format.dateTime(new Date(debate.created_at), { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <li className={cardClass('plain', 'group relative flex items-center gap-4 p-4 pr-3 transition duration-200 has-[>div>h2>a:hover]:brightness-125 sm:gap-5 sm:p-5')}>
      <MediatorImage look={debate.ai_persona} className="w-16 transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-105 sm:w-20" />
      <div className="min-w-0 flex-1">
        <h2 className="line-clamp-2 break-words text-[18px] font-semibold leading-snug tracking-[-0.015em]">
          <Link href={`/debates/${debate.id}`} className="outline-none after:absolute after:inset-0 after:rounded-[32px] focus-visible:after:outline-2 focus-visible:after:outline-blush">{debate.title}</Link>
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14px] text-soft">
          <StatusTag status={debate.status} />
          {t(`personas.${debate.ai_persona}.label`)}, {date}
        </p>
      </div>
      <button type="button" onClick={() => setIsDeleting(true)} aria-label={t('list.deleteAria', { title: debate.title })} className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-faint transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blush">
        <Trash2 size={17} aria-hidden />
      </button>
      <ConfirmDialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => remove.mutate(debate.id, { onSuccess: () => setIsDeleting(false) })}
        title={t('list.deleteTitle')}
        description={t('list.deleteBody', { title: debate.title })}
        confirmLabel={t('list.deleteConfirm')}
        isPending={remove.isPending}
        error={remove.error ? t(`errors.${getDebateErrorKey(remove.error)}`, { max: 0 }) : undefined}
      />
    </li>
  )
}
