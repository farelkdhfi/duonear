'use client'

import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { SelectField, TextArea, TextField, Toggle } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getPlannerErrorKey } from '../errors'
import { useCreatePlannerEvent } from '../queries'
import { createPlannerEventSchema, type CreatePlannerEventFormValues } from '../schemas'

const CATEGORIES = ['relationship', 'finance', 'birthday', 'anniversary', 'travel', 'health', 'work', 'other'] as const

export function EventFormDialog({ open, onClose, defaultDate, onCreated }: {
  open: boolean
  onClose: () => void
  defaultDate: string
  onCreated: (dateKey: string) => void
}) {
  const t = useTranslations('planner.form')
  const tv = useTranslations('planner.validation')
  const tc = useTranslations('planner.categories')
  const te = useTranslations('planner.errors')
  const { relationship } = useSpace()
  const create = useCreatePlannerEvent()
  const schema = useMemo(() => createPlannerEventSchema(tv), [tv])
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<CreatePlannerEventFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', category: 'relationship', isAllDay: false, eventDate: defaultDate, startTime: '', endTime: '' },
  })

  const submit = handleSubmit((values) => {
    create.mutate({ relationshipId: relationship.id, values }, {
      onSuccess: () => {
        reset()
        onClose()
        onCreated(values.eventDate)
      },
    })
  })

  return (
    <Dialog
      open={open}
      onClose={() => !create.isPending && onClose()}
      onSubmit={submit}
      title={t('title')}
      description={t('description')}
      footer={<Button type="submit" disabled={create.isPending}>{t(create.isPending ? 'submitting' : 'submit')}</Button>}
    >
      <div className="space-y-5">
        <TextField id="title" label={t('fields.title')} placeholder={t('placeholders.title')} error={errors.title?.message} autoFocus {...register('title')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="eventDate" type="date" label={t('fields.date')} error={errors.eventDate?.message} {...register('eventDate')} />
          <SelectField id="category" label={t('fields.category')} options={CATEGORIES.map((value) => ({ value, label: tc(value) }))} {...register('category')} />
        </div>
        <Toggle label={t('fields.allDay')} hint={t('fields.allDayHint')} {...register('isAllDay')} />
        {!watch('isAllDay') && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <TextField id="startTime" type="time" label={t('fields.startTime')} error={errors.startTime?.message} {...register('startTime')} />
            <TextField id="endTime" type="time" label={t('fields.endTime')} error={errors.endTime?.message} {...register('endTime')} />
          </div>
        )}
        <TextArea id="description" label={t('fields.description')} placeholder={t('placeholders.description')} error={errors.description?.message} {...register('description')} />
        {create.error && <Notice tone="error">{te(getPlannerErrorKey(create.error))}</Notice>}
      </div>
    </Dialog>
  )
}
