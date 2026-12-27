'use client'

import { useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppMenu } from './app-menu'
import { Brand } from './brand'

/** The phone menu. A native dialog keeps the focus inside and closes on Escape. */
export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('nav')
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
      aria-label={t('menu')}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-none translate-y-6 overflow-y-auto overscroll-contain rounded-t-[32px] bg-surface text-white opacity-0 transition duration-300 ease-out backdrop:bg-black/60 open:translate-y-0 open:opacity-100 starting:open:translate-y-6 starting:open:opacity-0 md:hidden"
    >
      {open && (
        <div className="flex flex-col gap-5 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-center justify-between pl-4">
            <Brand href="/dashboard" label={t('home')} onNavigate={onClose} />
            <Button variant="quiet" size="icon" onClick={onClose} aria-label={t('closeMenu')}>
              <X size={18} aria-hidden />
            </Button>
          </div>
          <AppMenu onNavigate={onClose} />
        </div>
      )}
    </dialog>
  )
}
