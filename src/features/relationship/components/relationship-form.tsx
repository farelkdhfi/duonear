'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/field'
import { getRelationshipErrorKey } from '../errors'
import { useUpdateRelationship } from '../queries'
import { getMaxStartedAt, NAME_MAX_LENGTH } from '../schemas'
import { useSpace } from '../space'

export function RelationshipForm() {
  const t = useTranslations('relationship.form')
  const te = useTranslations('relationship.errors')
  const { relationship } = useSpace()
  const update = useUpdateRelationship()
  const saved = { name: relationship.name, startedAt: relationship.started_at?.slice(0, 10) ?? '' }
  const [draft, setDraft] = useState<Partial<typeof saved>>({})
  const { name, startedAt } = { ...saved, ...draft }
  const isChanged = name.trim() !== saved.name || startedAt !== saved.startedAt

  function save(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() || !isChanged) return
    update.mutate({ relationshipName: name.trim(), startedAt: startedAt || null }, { onSuccess: () => setDraft({}) })
  }

  return (
    <Card surface="pink" className="p-6 sm:p-8">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('title')}</h2>
      <form onSubmit={save} className="mt-5 space-y-5">
        <TextField id="relationship_name" label={t('nameLabel')} value={name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder={t('namePlaceholder')} maxLength={NAME_MAX_LENGTH} />
        <TextField
          id="started_at"
          type="date"
          label={t('startedAtLabel')}
          value={startedAt}
          onChange={(event) => setDraft({ ...draft, startedAt: event.target.value })}
          max={getMaxStartedAt()}
          error={update.error ? te(getRelationshipErrorKey(update.error)) : undefined}
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={!name.trim() || !isChanged || update.isPending}>{t(update.isPending ? 'saving' : 'save')}</Button>
          {update.isSuccess && !isChanged && <p role="status" className="text-[15px] text-soft">{t('saved')}</p>}
        </div>
      </form>
    </Card>
  )
}
