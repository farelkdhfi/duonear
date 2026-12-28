'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { TextField } from '@/components/ui/field'
import { getRelationshipErrorKey } from '../errors'
import { useDeleteMyRelationship } from '../queries'
import { useSpace } from '../space'

/** Deletes everything of both people, so it asks to type the name first. */
export function DeleteRelationship() {
  const t = useTranslations('relationship.delete')
  const te = useTranslations('relationship.errors')
  const { relationship } = useSpace()
  const remove = useDeleteMyRelationship()
  const [isOpen, setIsOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const isMatch = typed.trim().toLowerCase() === relationship.name.trim().toLowerCase()

  function close() {
    if (remove.isPending) return
    setIsOpen(false)
    setTyped('')
  }
  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('title')}</h2>
      <p className="mt-2 text-[15px] leading-[1.55] text-soft">{t('warning')}</p>
      <Button variant="quiet" className="mt-5 !text-[#ff9db2]" onClick={() => setIsOpen(true)}>{t('open')}</Button>
      <Dialog
        open={isOpen}
        onClose={close}
        onSubmit={(event) => {
          event.preventDefault()
          if (isMatch) remove.mutate(typed)
        }}
        size="sm"
        title={t('confirmTitle')}
        description={t.rich('confirmPrompt', {
          relationshipName: relationship.name,
          name: (chunks) => <strong className="font-semibold text-white">{chunks}</strong>,
        })}
        footer={<Button type="submit" variant="danger" disabled={!isMatch || remove.isPending}>{t(remove.isPending ? 'deleting' : 'confirm')}</Button>}
      >
        <TextField
          id="confirm_name"
          aria-label={t('confirmLabel')}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          placeholder={relationship.name}
          autoComplete="off"
          autoFocus
          error={remove.error ? te(getRelationshipErrorKey(remove.error)) : undefined}
        />
      </Dialog>
    </Card>
  )
}
