'use client'

import type { FormEvent } from 'react'
import { useTimeZone, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { TextArea, TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { zonedNow } from '@/lib/date'
import { useCreateCountdown } from '../queries'

export function CountdownFormDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const t = useTranslations('countdown.form')
  const { relationship, you, partner } = useSpace()
  const today = zonedNow(useTimeZone()).dateKey
  const create = useCreateCountdown()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim()
    create.mutate({
      relationship_id: relationship.id,
      title: text('title'),
      description: text('description') || null,
      location: text('location') || null,
      // The time counts in the time zone of this device.
      meetup_date: new Date(`${text('date')}T${text('time')}:00`).toISOString(),
      location_user_a_id: you.id,
      location_user_a_text: text('yourPlace') || null,
      location_user_b_id: partner.id,
      location_user_b_text: text('partnerPlace') || null,
      distance_km: text('distance') ? Number(text('distance')) : null,
    }, {
      onSuccess: ({ id }) => {
        onClose()
        onCreated(id)
      },
    })
  }

  return (
    <Dialog
      open={open}
      onClose={() => !create.isPending && onClose()}
      onSubmit={submit}
      title={t('title')}
      description={t('description')}
      footer={<Button type="submit" disabled={create.isPending}>{t(create.isPending ? 'saving' : 'submit')}</Button>}
    >
      <div className="space-y-5">
        <TextField id="countdown-title" name="title" label={t('name')} placeholder={t('namePlaceholder')} required pattern=".*\S.*" maxLength={100} autoFocus />
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <TextField id="countdown-date" name="date" type="date" label={t('date')} min={today} required />
          <TextField id="countdown-time" name="time" type="time" label={t('time')} defaultValue="12:00" required />
        </div>
        <TextField id="countdown-location" name="location" label={t('location')} placeholder="Bandung" />
        <TextArea id="countdown-description" name="description" label={t('note')} placeholder={t('notePlaceholder')} />
        <details className="group">
          <summary className="w-max cursor-pointer rounded-full text-[15px] font-medium text-soft transition hover:text-white focus-visible:outline-2 focus-visible:outline-blush">{t('more')}</summary>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <TextField id="countdown-you" name="yourPlace" label={t('placeOf', { name: you.name })} placeholder="Bandung" />
            <TextField id="countdown-partner" name="partnerPlace" label={t('placeOf', { name: partner.name })} placeholder="Jakarta" />
            <TextField id="countdown-distance" name="distance" type="number" min="0" step="0.1" inputMode="decimal" label={t('distance')} placeholder="150" />
          </div>
        </details>
        {create.error && <Notice tone="error">{t('failed')}</Notice>}
      </div>
    </Dialog>
  )
}
