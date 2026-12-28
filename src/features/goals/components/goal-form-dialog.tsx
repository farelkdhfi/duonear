'use client'

import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { SelectField, TextArea, TextField } from '@/components/ui/field'
import { MoneyField } from '@/components/ui/money-field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getGoalErrorKey } from '../errors'
import { useCreateGoal, useUpdateGoal } from '../queries'
import { createGoalSchema, type CreateGoalFormValues } from '../schemas'
import type { Goal } from '../types'

const CATEGORIES = ['personal', 'vacation', 'wedding', 'house', 'education', 'business', 'savings', 'other'] as const

const toFormValues = (goal?: Goal): CreateGoalFormValues => ({
  title: goal?.title ?? '',
  description: goal?.description ?? '',
  category: goal?.category ?? 'personal',
  targetAmount: goal?.target_amount ?? undefined,
  deadline: goal?.deadline ?? '',
})

/** Makes a new goal, or changes the one it is given. */
export function GoalFormDialog({ open, onClose, goal }: { open: boolean; onClose: () => void; goal?: Goal }) {
  const t = useTranslations('goals.form')
  const tv = useTranslations('goals.validation')
  const tc = useTranslations('goals.categories')
  const te = useTranslations('goals.errors')
  const { relationship } = useSpace()
  const create = useCreateGoal()
  const update = useUpdateGoal(relationship.id)
  const { isPending, error } = goal ? update : create
  const schema = useMemo(() => createGoalSchema(tv), [tv])
  const values = useMemo(() => toFormValues(goal), [goal])
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateGoalFormValues>({ resolver: zodResolver(schema), defaultValues: values })

  function close() {
    if (isPending) return
    reset(values)
    onClose()
  }
  const submit = handleSubmit((form) => {
    const onSuccess = () => {
      reset(goal ? form : values)
      onClose()
    }
    if (goal) update.mutate({ goalId: goal.id, values: form }, { onSuccess })
    else create.mutate({ relationshipId: relationship.id, values: form }, { onSuccess })
  })

  return (
    <Dialog
      open={open}
      onClose={close}
      onSubmit={submit}
      title={t(goal ? 'editTitle' : 'title')}
      description={goal ? undefined : t('description')}
      footer={<Button type="submit" disabled={isPending}>{t(isPending ? 'saving' : 'submit')}</Button>}
    >
      <div className="space-y-5">
        <TextField id="title" label={t('fields.title')} placeholder={t('placeholders.title')} error={errors.title?.message} autoFocus {...register('title')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <MoneyField id="targetAmount" name="targetAmount" register={register} label={t('fields.targetAmount')} placeholder={t('placeholders.targetAmount')} error={errors.targetAmount?.message} />
          <TextField id="deadline" type="date" label={t('fields.deadline')} error={errors.deadline?.message} {...register('deadline')} />
        </div>
        <SelectField id="category" label={t('fields.category')} options={CATEGORIES.map((value) => ({ value, label: tc(value) }))} {...register('category')} />
        <TextArea id="description" label={t('fields.description')} placeholder={t('placeholders.description')} error={errors.description?.message} {...register('description')} />
        {error && <Notice tone="error">{te(getGoalErrorKey(error))}</Notice>}
      </div>
    </Dialog>
  )
}
