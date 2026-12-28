'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Pin, Plus, Star, type LucideIcon } from 'lucide-react'
import curious from '@/assets/fluffy/blue-curious.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Segmented } from '@/components/ui/segmented'
import { Tag } from '@/components/ui/tag'
import { useSpace } from '@/features/relationship/space'
import { useRelativeTime } from '@/lib/use-relative-time'
import { getNoteErrorKey } from '../errors'
import { useNotes, useToggleNoteFavorite, useToggleNotePin } from '../queries'
import type { NoteWithDetails } from '../types'
import { NoteDialog } from './note-dialog'

const PREVIEW_ITEMS = 4

export function NotesScreen() {
  const t = useTranslations('notes')
  const { relationship } = useSpace()
  const { data: notes = [], isLoading, error, refetch } = useNotes(relationship.id)
  const [filter, setFilter] = useState<'all' | 'favorites'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  if (isLoading) return <PageLoader />
  const favorites = notes.filter((note) => note.is_favorite)
  const shown = filter === 'favorites' ? favorites : notes
  const add = () => setOpenId('new')
  return (
    <Page
      title={t('page.title')}
      description={t('page.description')}
      actions={notes.length > 0 && <Button onClick={add}><Plus size={18} aria-hidden />{t('board.writeNew')}</Button>}
    >
      {error ? <ErrorState title={t(`errors.${getNoteErrorKey(error)}`)} onRetry={refetch} />
        : notes.length === 0 ? <EmptyState stacked image={curious} title={t('board.emptyTitle')} description={t('board.emptyDescription')} action={<Button onClick={add}>{t('board.writeNew')}</Button>} />
        : (
          <>
            {favorites.length > 0 && (
              <Segmented
                label={t('board.filterLabel')}
                value={filter}
                onChange={setFilter}
                options={[{ value: 'all', label: t('board.all') }, { value: 'favorites', label: t('board.favorites'), count: favorites.length }]}
                className="mb-5"
              />
            )}
            {filter === 'favorites' && favorites.length === 0 && <p className="py-8 text-[16px] text-soft">{t('board.noFavorites')}</p>}
            <ul className="gap-4 sm:columns-2 xl:columns-3">
              {shown.map((note) => (
                <li key={note.id} className="mb-4 break-inside-avoid">
                  <NoteCard note={note} onOpen={() => setOpenId(note.id)} />
                </li>
              ))}
            </ul>
          </>
        )}
      <NoteDialog
        key={openId ?? 'closed'}
        open={openId !== null}
        note={notes.find((note) => note.id === openId)}
        onClose={() => setOpenId(null)}
      />
    </Page>
  )
}

function NoteCard({ note, onOpen }: { note: NoteWithDetails; onOpen: () => void }) {
  const t = useTranslations('notes.card')
  const ago = useRelativeTime()
  const { relationship, personOf } = useSpace()
  const favorite = useToggleNoteFavorite(relationship.id)
  const pin = useToggleNotePin(relationship.id)
  const editor = personOf(note.last_edited_by ?? note.created_by)
  const items = note.checklist_items
  return (
    <article className={cardClass(personOf(note.created_by).tone, 'relative p-5 transition duration-200 has-[>h2>button:hover]:brightness-110 sm:p-6')}>
      <div className="mb-3 flex min-h-10 items-center justify-between gap-2">
        {note.category ? <Tag>{note.category}</Tag> : <span />}
        <div className="relative z-10 flex gap-1">
          <Mark icon={Star} isOn={note.is_favorite} label={t(note.is_favorite ? 'favoriteRemove' : 'favoriteAdd')} onClick={() => favorite.mutate({ noteId: note.id, isFavorite: !note.is_favorite })} />
          <Mark icon={Pin} isOn={note.is_pinned} label={t(note.is_pinned ? 'pinRemove' : 'pinAdd')} onClick={() => pin.mutate({ noteId: note.id, isPinned: !note.is_pinned })} />
        </div>
      </div>
      <h2 className="break-words text-[20px] font-semibold leading-snug tracking-[-0.02em]">
        {/* The whole card opens the note, except the two marks above. */}
        <button type="button" onClick={onOpen} className="text-left outline-none after:absolute after:inset-0 after:rounded-[32px] focus-visible:after:outline-2 focus-visible:after:outline-blush">{note.title}</button>
      </h2>
      {note.content && <p className="mt-2 line-clamp-[8] whitespace-pre-line break-words text-[16px] leading-[1.55] text-[#d2cdd5]">{note.content}</p>}
      {items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {items.slice(0, PREVIEW_ITEMS).map((item) => (
            <li key={item.id} className={`flex items-start gap-2.5 text-[15px] leading-snug ${item.is_completed ? 'text-faint line-through' : ''}`}>
              <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full ${item.is_completed ? 'bg-white/20 text-white' : 'border-2 border-white/25'}`}>
                {item.is_completed && <Check size={12} strokeWidth={3} />}
              </span>
              <span className="min-w-0 break-words">{item.content}</span>
            </li>
          ))}
          {items.length > PREVIEW_ITEMS && <li className="text-[14px] text-soft">{t('moreItems', { count: items.length - PREVIEW_ITEMS })}</li>}
        </ul>
      )}
      <p className="mt-4 text-[14px] text-soft">{editor.name}, <time dateTime={note.updated_at}>{ago(note.updated_at)}</time></p>
    </article>
  )
}

function Mark({ icon: Icon, isOn, label, onClick }: { icon: LucideIcon; isOn: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} aria-pressed={isOn} onClick={onClick} className="grid size-10 place-items-center rounded-full text-faint transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blush active:scale-90 aria-pressed:text-white">
      <Icon size={17} aria-hidden fill={isOn ? 'currentColor' : 'none'} />
    </button>
  )
}
