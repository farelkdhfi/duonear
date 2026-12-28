'use client'

import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/dialog'
import { AppMenu } from './app-menu'
import { Brand } from './brand'

/** The full menu on phones. */
export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('nav')
  return (
    <Modal open={open} onClose={onClose} label={t('menu')} className="md:hidden">
      <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center justify-between pl-4">
          <Brand href="/dashboard" label={t('home')} onNavigate={onClose} />
          <Button variant="quiet" size="icon" onClick={onClose} aria-label={t('closeMenu')}>
            <X size={18} aria-hidden />
          </Button>
        </div>
        <AppMenu onNavigate={onClose} />
      </div>
    </Modal>
  )
}
