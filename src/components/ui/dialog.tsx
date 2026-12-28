'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { Button } from './button'
import { Notice } from './notice'

const sheet = 'm-0 mt-auto max-h-[90dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[32px] bg-surface text-white opacity-0 outline-none transition duration-300 ease-out backdrop:bg-black/60 open:flex open:opacity-100 max-sm:open:translate-y-0 starting:open:translate-y-6 starting:open:opacity-0'

interface ModalProps {
  open: boolean
  onClose: () => void
  label?: string
  labelledBy?: string
  className?: string
  children: ReactNode
}

/** A native modal dialog. It keeps the focus inside, closes on Escape, and stops the page from scrolling. */
export function Modal({ open, onClose, label, labelledBy, className = '', children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!open) return
    const element = dialog.current
    const overflow = document.body.style.overflow
    element?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      element?.close()
      document.body.style.overflow = overflow
    }
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      aria-labelledby={labelledBy}
      onClose={(event) => event.target === event.currentTarget && open && onClose()}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      className={`${sheet} ${className}`}
    >
      {open && children}
    </dialog>
  )
}

const widths = { sm: 'sm:max-w-[440px]', md: 'sm:max-w-[600px]', lg: 'sm:max-w-[920px]' }

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  size?: keyof typeof widths
  /** Buttons that stay in view below the content. */
  footer?: ReactNode
  /** Turns the content and footer into one form. */
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void
  children?: ReactNode
}

/** A sheet from the bottom on phones, a centred card on larger screens. */
export function Dialog({ open, onClose, title, description, size = 'md', footer, onSubmit, children }: DialogProps) {
  const t = useTranslations('common')
  const titleId = useId()
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} className={`sm:m-auto sm:rounded-[32px] ${widths[size]}`}>
      <Body onSubmit={onSubmit}>
        <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-7 sm:pt-7">
          <div className="min-w-0 pt-1">
            <h2 id={titleId} className="text-balance break-words text-[24px] font-semibold leading-tight tracking-[-0.03em]">{title}</h2>
            {description && <p className="mt-2 text-[15px] leading-[1.5] text-soft">{description}</p>}
          </div>
          <Button variant="quiet" size="icon" onClick={onClose} aria-label={t('close')}>
            <X size={18} aria-hidden />
          </Button>
        </div>
        {children && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-1 sm:px-7 sm:pb-7">{children}</div>}
        {footer && (
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-white/[0.07] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 max-sm:*:flex-1 sm:px-7">
            {footer}
          </div>
        )}
      </Body>
    </Modal>
  )
}

function Body({ onSubmit, children }: Pick<DialogProps, 'onSubmit' | 'children'>) {
  const className = 'flex min-h-0 flex-col'
  return onSubmit
    ? <form onSubmit={onSubmit} noValidate className={className}>{children}</form>
    : <div className={className}>{children}</div>
}

/** Asks before something is deleted for good. */
export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel, isPending = false, error }: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description?: ReactNode
  confirmLabel: string
  isPending?: boolean
  error?: string
}) {
  const t = useTranslations('common')
  return (
    <Dialog
      open={open}
      onClose={() => !isPending && onClose()}
      title={title}
      description={description}
      size="sm"
      footer={(
        <>
          <Button variant="quiet" onClick={onClose} disabled={isPending}>{t('cancel')}</Button>
          <Button variant="danger" onClick={onConfirm} disabled={isPending} aria-busy={isPending}>{confirmLabel}</Button>
        </>
      )}
    >
      {error && <Notice tone="error">{error}</Notice>}
    </Dialog>
  )
}
