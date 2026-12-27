'use client'

import type { ReactNode } from 'react'
import Link, { useLinkStatus } from 'next/link'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'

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

const styles = {
  primary:
    'h-13 min-w-[210px] bg-white px-8 text-[16px] text-[#141214] hover:bg-[#fbd9e8] active:scale-[0.98]',
  quiet: 'h-10 bg-white/10 px-5 text-[14px] text-white hover:bg-white/20',
}

/** The way into the app. Signed-in people are redirected from /login. */
export function StartLink({ variant = 'primary', children }: { variant?: keyof typeof styles; children: ReactNode }) {
  return (
    <Link
      href="/login"
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f6b0d0] ${styles[variant]}`}
    >
      <Label>{children}</Label>
    </Link>
  )
}
