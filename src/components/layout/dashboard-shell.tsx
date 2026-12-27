'use client'

import { useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { inter } from '@/lib/inter'
import { AppMenu } from './app-menu'
import { BottomNav } from './bottom-nav'
import { Brand } from './brand'
import { MenuSheet } from './menu-sheet'

export default function DashboardShell({ children }: { children: ReactNode }) {
  const t = useTranslations('nav')
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className={`${inter.className} flex min-h-svh bg-primary text-white antialiased`}>
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-5 overflow-y-auto px-3 pt-6 [scrollbar-width:none] md:flex">
        <div className="px-4">
          <Brand href="/dashboard" label={t('home')} />
        </div>
        <AppMenu />
      </aside>
      <main className="min-w-0 flex-1 pb-28 md:pb-0">{children}</main>
      <BottomNav onMore={() => setMenuOpen(true)} />
      <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}
