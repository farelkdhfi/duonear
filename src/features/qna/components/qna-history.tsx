'use client'

import { useId, useState } from 'react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { ChevronDown, Trash2 } from 'lucide-react'
import curious from '@/assets/fluffy/blue-curious.webp'
import { Button } from '@/components/ui/button'
import { Card, cardClass } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpace } from '@/features/relationship/space'
import { getQnaErrorKey } from '../errors'
import { getLocalizedQuestion } from '../localization'
import { useDeleteSession, useQnaHistory, useSessionDetail } from '../queries'
import type { QnaHistoryItem } from '../types'
import { BothAnswers } from './answer-card'

export function QnaHistory() {
  const t = useTranslations('qna')
  const { data: history = [], isLoading, error, refetch } = useQnaHistory()
  const [openId, setOpenId] = useState<string | null>(null)
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((key) => <Skeleton key={key} className="h-24 rounded-[32px]" />)}</div>
  if (error) return <ErrorState title={t(`errors.${getQnaErrorKey(error)}`)} onRetry={refetch} />
  if (history.length === 0) {
    return <Card className="p-6"><EmptyState image={curious} title={t('history.emptyTitle')} description={t('history.emptyDescription')} /></Card>
  }
  return (
    <ul className="space-y-3">
      {history.map((item) => (
        <HistoryItem
          key={item.session_id}
          item={item}
          isOpen={openId === item.session_id}
          onToggle={() => setOpenId(openId === item.session_id ? null : item.session_id)}
        />
      ))}
    </ul>
  )
}

function HistoryItem({ item, isOpen, onToggle }: { item: QnaHistoryItem; isOpen: boolean; onToggle: () => void }) {
  const t = useTranslations('qna')
  const locale = useLocale()
  const format = useFormatter()
  const panelId = useId()
  const date = format.dateTime(new Date(item.completed_at ?? item.created_at), { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <li className={cardClass('plain')}>
      <h2>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="group flex w-full items-center justify-between gap-4 rounded-[32px] p-5 text-left transition hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush sm:px-7"
        >
          <span className="min-w-0">
            <span className="block break-words text-[18px] font-semibold leading-snug tracking-[-0.01em]">{getLocalizedQuestion(item, locale)}</span>
            <span className="mt-1 block text-[14px] text-soft">{t(`categories.${item.category}.name`)}, {date}</span>
          </span>
          <ChevronDown size={20} aria-hidden className="shrink-0 text-soft transition-transform duration-300 group-aria-expanded:rotate-180" />
        </button>
      </h2>
      <div id={panelId} hidden={!isOpen}>{isOpen && <HistoryAnswers sessionId={item.session_id} />}</div>
    </li>
  )
}

function HistoryAnswers({ sessionId }: { sessionId: string }) {
  const t = useTranslations('qna')
  const { you, partner } = useSpace()
  const { data: session, isLoading, error, refetch } = useSessionDetail(sessionId)
  const remove = useDeleteSession()
  const [isDeleting, setIsDeleting] = useState(false)
  return (
    <div className="px-3 pb-3 sm:px-4 sm:pb-4">
      {isLoading ? <Skeleton className="h-36 rounded-[32px]" />
        : session ? <BothAnswers session={session} you={you} partner={partner} />
        : <ErrorState title={t(`errors.${error ? getQnaErrorKey(error) : 'notFound'}`)} onRetry={refetch} />}
      <Button variant="quiet" size="sm" onClick={() => setIsDeleting(true)} className="mt-3">
        <Trash2 size={16} aria-hidden />
        {t('history.delete')}
      </Button>
      <ConfirmDialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => remove.mutate(sessionId, { onSuccess: () => setIsDeleting(false) })}
        title={t('history.deleteTitle')}
        description={t('history.deleteBody')}
        confirmLabel={t('history.delete')}
        isPending={remove.isPending}
        error={remove.error ? t(`errors.${getQnaErrorKey(remove.error)}`) : undefined}
      />
    </div>
  )
}
