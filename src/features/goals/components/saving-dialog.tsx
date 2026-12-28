'use client'

import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { TextField } from '@/components/ui/field'
import { MoneyField } from '@/components/ui/money-field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getSavingErrorKey } from '@/features/savings/errors'
import { useCreateSaving } from '@/features/savings/queries'
import { createSavingSchema, type CreateSavingFormValues } from '@/features/savings/schemas'

export function SavingDialog({ open, onClose, goalId }: { open: boolean; onClose: () => void; goalId: string }) {
  const t = useTranslations('savings.form')
  const tv = useTranslations('savings.validation')
  const te = useTranslations('savings.errors')
  const { relationship } = useSpace()
  const create = useCreateSaving()
  const schema = useMemo(() => createSavingSchema(tv), [tv])
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateSavingFormValues>({ resolver: zodResolver(schema) })

  const submit = handleSubmit((values) => {
    create.mutate({ relationshipId: relationship.id, goalId, amount: values.amount, note: values.note }, {
      onSuccess: () => {
        reset()
        onClose()
      },
    })
  })
  return (
    <Dialog
      open={open}
      onClose={() => !create.isPending && onClose()}
      onSubmit={submit}
      size="sm"
      title={t('title')}
      footer={<Button type="submit" disabled={create.isPending}>{t(create.isPending ? 'submitting' : 'submit')}</Button>}
    >
      <div className="space-y-5">
        <MoneyField id="amount" name="amount" register={register} label={t('amount')} placeholder={t('placeholders.amount')} error={errors.amount?.message} autoFocus />
        <TextField id="note" label={t('note')} placeholder={t('placeholders.note')} error={errors.note?.message} {...register('note')} />
        {create.error && <Notice tone="error">{te(getSavingErrorKey(create.error))}</Notice>}
      </div>
    </Dialog>
  )
}
