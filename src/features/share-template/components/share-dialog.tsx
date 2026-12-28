'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Dialog } from '@/components/ui/dialog'
import { Notice } from '@/components/ui/notice'
import { PictureButtons, ScaledCard, useCardPicture, type CardPicture } from './card-picture'

const PREVIEW_WIDTH = 340

interface ShareDialogProps extends CardPicture {
  open: boolean
  onClose: () => void
  description?: string
  card: ReactNode
  /** Controls next to the card, such as the choice of colours. */
  children?: ReactNode
}

/** Shows a card and turns it into a picture to download or share. */
export function ShareDialog({ open, onClose, description, card, children, ...cardPicture }: ShareDialogProps) {
  const t = useTranslations('common.share')
  const picture = useCardPicture(cardPicture)
  const { title, width, height } = cardPicture
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={children ? 'lg' : 'sm'}
      footer={<PictureButtons picture={picture} />}
    >
      <div className={children ? 'grid items-start gap-7 md:grid-cols-[minmax(0,340px)_1fr]' : ''}>
        <ScaledCard width={width} height={height} maxWidth={Math.min(width, PREVIEW_WIDTH)} cardRef={picture.cardRef} className="mx-auto rounded-[24px]">{card}</ScaledCard>
        {children && <div className="min-w-0">{children}</div>}
      </div>
      {picture.status === 'failed' && <div className="mt-5"><Notice tone="error">{t('failed')}</Notice></div>}
    </Dialog>
  )
}
