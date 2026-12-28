'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Trash2 } from 'lucide-react'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Notice } from '@/components/ui/notice'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpace } from '@/features/relationship/space'
import { useRelativeTime } from '@/lib/use-relative-time'
import { useDeleteConversation, useMyConversations } from '../queries'

export function ConversationsDialog({ open, onClose, activeId, onOpen }: {
  open: boolean
  onClose: () => void
  activeId: string | undefined
  /** Without an id it opens a new chat. */
  onOpen: (conversationId?: string) => void
}) {
  const t = useTranslations('aiAssistant')
  const ago = useRelativeTime()
  const { relationship } = useSpace()
  const { data: conversations = [], isLoading, error } = useMyConversations(relationship.id)
  const remove = useDeleteConversation(relationship.id)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  return (
    <Dialog open={open} onClose={onClose} title={t('history')} size="sm">
      {isLoading ? <Skeleton className="h-40 rounded-[24px]" />
        : error ? <Notice tone="error">{t('loadError')}</Notice>
        : conversations.length === 0 ? <p className="text-[16px] leading-[1.5] text-soft">{t('noConversations')}</p>
        : (
          <ul className="-mx-2 space-y-1">
            {conversations.map((conversation) => (
              <li key={conversation.id} className="flex items-center gap-1">
                <button type="button" onClick={() => onOpen(conversation.id)} aria-current={conversation.id === activeId ? 'page' : undefined} className="min-w-0 flex-1 rounded-[22px] px-4 py-3 text-left transition hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush aria-[current]:bg-white/10">
                  <span className="block truncate text-[16px] font-medium">{conversation.title || t('untitled')}</span>
                  <time dateTime={conversation.updated_at} className="block text-[14px] text-faint">{ago(conversation.updated_at)}</time>
                </button>
                <button type="button" onClick={() => setDeletingId(conversation.id)} aria-label={t('delete', { title: conversation.title || t('untitled') })} className="grid size-10 shrink-0 place-items-center rounded-full text-faint transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blush">
                  <Trash2 size={17} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      <ConfirmDialog
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId, {
          onSuccess: () => {
            if (deletingId === activeId) onOpen()
            setDeletingId(null)
          },
        })}
        title={t('deleteTitle')}
        description={t('deleteBody')}
        confirmLabel={t('deleteConfirm')}
        isPending={remove.isPending}
        error={remove.error ? t('deleteError') : undefined}
      />
    </Dialog>
  )
}
