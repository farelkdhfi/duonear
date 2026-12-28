'use client'

import { useTranslations } from 'next-intl'
import { ButtonLink } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

/** Explains a limit of the current plan and leads to the other plans. */
export function UpgradeDialog({ open, onClose, title, description }: {
  open: boolean
  onClose: () => void
  title: string
  description: string
}) {
  const t = useTranslations('common.template')
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={<ButtonLink href="/subscription/plan">{t('seePlans')}</ButtonLink>}
    />
  )
}
