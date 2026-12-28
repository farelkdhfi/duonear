'use client'

import { useState, type KeyboardEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Plus, X } from 'lucide-react'
import { Button } from './button'
import { inputClass } from './field'

export interface ChecklistItem { id: string; text: string; done: boolean }

/** A list of small steps to tick off, with a field to add more. */
export function Checklist({ items, onToggle, onDelete, onAdd, isBusy = false }: {
  items: ChecklistItem[]
  onToggle: (item: ChecklistItem) => void
  onDelete: (id: string) => void
  onAdd: (text: string) => void
  isBusy?: boolean
}) {
  const t = useTranslations('common.checklist')
  const [draft, setDraft] = useState('')

  function add() {
    if (!draft.trim()) return
    onAdd(draft.trim())
    setDraft('')
  }
  function onKeyDown(event: KeyboardEvent) {
    // Not while a word is still being put together on an Asian keyboard.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    add()
  }

  return (
    <div>
      {items.length > 0 && (
        <ul className="mb-3 space-y-1">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-1">
              <label className="relative flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-[16px] px-2 transition hover:bg-white/[0.05]">
                <input type="checkbox" checked={item.done} disabled={isBusy} onChange={() => onToggle(item)} className="peer sr-only" />
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-white/25 text-transparent transition peer-checked:border-blush peer-checked:bg-blush peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blush">
                  <Check size={14} strokeWidth={3} />
                </span>
                <span className="min-w-0 break-words text-[16px] leading-snug peer-checked:text-faint peer-checked:line-through">{item.text}</span>
              </label>
              <button type="button" disabled={isBusy} aria-label={t('delete', { item: item.text })} onClick={() => onDelete(item.id)} className="grid size-10 shrink-0 place-items-center rounded-full text-faint transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blush">
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label={t('add')}
          placeholder={t('placeholder')}
          maxLength={200}
          enterKeyHint="done"
          className={inputClass}
        />
        <Button variant="quiet" size="iconLg" onClick={add} disabled={!draft.trim()} aria-label={t('add')}>
          <Plus size={19} aria-hidden />
        </Button>
      </div>
    </div>
  )
}
