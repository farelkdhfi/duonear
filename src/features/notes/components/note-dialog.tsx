'use client'

import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Checklist, type ChecklistItem } from '@/components/ui/checklist'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { TextArea, TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getNoteErrorKey } from '../errors'
import { useAddChecklistItem, useCreateNote, useDeleteChecklistItem, useDeleteNote, useToggleChecklistItem, useUpdateNote } from '../queries'
import { createNoteSchema, type CreateNoteFormValues } from '../schemas'
import type { NoteWithDetails } from '../types'

/** Writes a new note, or opens the one it is given. */
export function NoteDialog({ open, onClose, note }: { open: boolean; onClose: () => void; note?: NoteWithDetails }) {
  const t = useTranslations('notes')
  const tv = useTranslations('notes.validation')
  const tc = useTranslations('common')
  const { relationship } = useSpace()
  const create = useCreateNote(relationship.id)
  const update = useUpdateNote(relationship.id)
  const remove = useDeleteNote(relationship.id)
  const [isDeleting, setIsDeleting] = useState(false)
  const [newItems, setNewItems] = useState<ChecklistItem[]>([])
  const { isPending, error } = note ? update : create

  const schema = useMemo(() => createNoteSchema(tv), [tv])
  const { register, handleSubmit, formState: { errors } } = useForm<CreateNoteFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: note?.title ?? '', content: note?.content ?? '', category: note?.category ?? '' },
  })
  const submit = handleSubmit(({ title, content, category }) => {
    const values = { title: title.trim(), content: content?.trim() || undefined, category: category?.trim() || undefined }
    if (note) update.mutate({ noteId: note.id, values }, { onSuccess: onClose })
    else create.mutate({ relationshipId: relationship.id, values: { ...values, checklistItems: newItems.map((item) => item.text) } }, { onSuccess: onClose })
  })

  return (
    <>
      <Dialog
        open={open && !isDeleting}
        onClose={() => !isPending && onClose()}
        onSubmit={submit}
        title={t(note ? 'board.editTitle' : 'board.newTitle')}
        footer={(
          <>
            {note && (
              <Button variant="quiet" className="sm:mr-auto" onClick={() => setIsDeleting(true)}>
                <Trash2 size={17} aria-hidden />
                {tc('delete')}
              </Button>
            )}
            <Button type="submit" disabled={isPending}>{t(isPending ? 'board.saving' : 'board.save')}</Button>
          </>
        )}
      >
        <div className="space-y-5">
          <TextField id="note-title" label={t('board.titleLabel')} placeholder={t('board.titlePlaceholder')} error={errors.title?.message} autoFocus={!note} {...register('title')} />
          <TextArea id="note-content" rows={6} label={t('board.contentLabel')} placeholder={t('board.contentPlaceholder')} error={errors.content?.message} {...register('content')} />
          <div>
            <p className="mb-2 text-[14px] font-medium text-[#c4bfc8]">{t('board.checklistLabel')}</p>
            {note
              ? <SavedChecklist note={note} />
              : (
                <Checklist
                  items={newItems}
                  onAdd={(text) => setNewItems([...newItems, { id: crypto.randomUUID(), text, done: false }])}
                  onDelete={(id) => setNewItems(newItems.filter((item) => item.id !== id))}
                  onToggle={(changed) => setNewItems(newItems.map((item) => item.id === changed.id ? { ...item, done: !item.done } : item))}
                />
              )}
          </div>
          <TextField id="note-category" label={t('board.categoryLabel')} placeholder={t('board.categoryPlaceholder')} error={errors.category?.message} {...register('category')} />
          {error && <Notice tone="error">{t(`errors.${getNoteErrorKey(error)}`)}</Notice>}
        </div>
      </Dialog>
      {note && (
        <ConfirmDialog
          open={open && isDeleting}
          onClose={() => setIsDeleting(false)}
          onConfirm={() => remove.mutate(note.id, { onSuccess: onClose })}
          title={t('card.deleteTitle')}
          description={t('card.deleteWarning', { title: note.title })}
          confirmLabel={t(remove.isPending ? 'card.deleting' : 'card.deleteConfirm')}
          isPending={remove.isPending}
          error={remove.error ? t(`errors.${getNoteErrorKey(remove.error)}`) : undefined}
        />
      )}
    </>
  )
}

/** Changes to the list of a saved note are kept right away. */
function SavedChecklist({ note }: { note: NoteWithDetails }) {
  const { relationship } = useSpace()
  const add = useAddChecklistItem(relationship.id)
  const toggle = useToggleChecklistItem(relationship.id)
  const remove = useDeleteChecklistItem(relationship.id)
  const last = Math.max(-1, ...note.checklist_items.map((item) => item.position))
  return (
    <Checklist
      items={note.checklist_items.map((item) => ({ id: item.id, text: item.content, done: item.is_completed }))}
      isBusy={toggle.isPending || remove.isPending}
      onAdd={(content) => add.mutate({ noteId: note.id, content, position: last + 1 })}
      onToggle={(item) => toggle.mutate({ itemId: item.id, isCompleted: !item.done })}
      onDelete={(id) => remove.mutate(id)}
    />
  )
}
