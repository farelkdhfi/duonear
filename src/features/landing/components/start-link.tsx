'use client'

import type { ReactNode } from 'react'
import { useLinkStatus } from 'next/link'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { ButtonLink } from '@/components/ui/button'

function Label({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus()
  const t = useTranslations('common')
  if (!pending) return children
  return (
    <>
      <Loader2 size={16} className="animate-spin" aria-hidden />
      {t('loading')}
    </>
  )
}

/** The way into the app. Signed-in people are redirected from /login. */
export function StartLink({ variant = 'primary', children }: { variant?: 'primary' | 'quiet'; children: ReactNode }) {
  const look = variant === 'primary' ? { size: 'lg', className: 'min-w-[210px]' } as const : { size: 'sm' } as const
  return (
    <ButtonLink href="/login" variant={variant} {...look}>
      <Label>{children}</Label>
    </ButtonLink>
  )
}
