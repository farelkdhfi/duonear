'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { Loader2, Lock, LogOut } from 'lucide-react'
import { LanguageSwitcher } from '@/components/language-switcher'
import { cardClass } from '@/components/ui/card'
import { PlanBadge } from '@/features/subscription/components/plan-badge'
import { createClient } from '@/lib/supabase/client'
import { navGroups, navItems } from './nav-config'
import { NavLink, useSpaceStatus } from './nav-link'

const row = 'flex min-h-11 w-full items-center gap-3 rounded-full px-4 md:min-h-9 text-[15px] font-medium transition-colors duration-200'

/** The full menu. The sidebar and the phone sheet both show this. */
export function AppMenu({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('nav')
  const { isWaiting } = useSpaceStatus()
  return (
    <div className="flex flex-1 flex-col gap-5">
      <PlanBadge onNavigate={onNavigate} />

      {isWaiting && (
        <p className={cardClass('pink', 'flex gap-3 !rounded-[24px] p-4 text-[14px] leading-[1.5] text-soft')}>
          <Lock size={16} aria-hidden className="mt-0.5 shrink-0 text-blush" />
          {t('lockedHint')}
        </p>
      )}

      <nav aria-label={t('menu')} className="space-y-4 md:space-y-3">
        {navGroups.map(({ title, items }) => (
          <div key={title ?? 'main'}>
            {title && <h2 className="mb-1 px-4 text-[13px] font-medium text-faint">{t(`groups.${title}`)}</h2>}
            <ul>
              {items.map((item) => {
                const Icon = navItems[item].icon
                return (
                  <li key={item}>
                    <NavLink
                      item={item}
                      onNavigate={onNavigate}
                      className={`group ${row} text-soft aria-[current=page]:bg-white/10 aria-[current=page]:text-white [&:is(a)]:hover:bg-white/[0.06] [&:is(a)]:hover:text-white`}
                    >
                      <Icon size={18} aria-hidden className="shrink-0 transition-transform duration-300 group-aria-[current=page]:text-blush motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110" />
                      {t(`items.${item}`)}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-1 pt-2 md:sticky md:bottom-0 md:bg-primary md:pb-4 md:before:pointer-events-none md:before:absolute md:before:inset-x-0 md:before:bottom-full md:before:h-8 md:before:bg-linear-to-t md:before:from-primary">
        <div className="flex min-h-11 items-center justify-between px-4">
          <span className="text-[15px] font-medium text-soft">{t('language')}</span>
          <LanguageSwitcher />
        </div>
        <LogoutButton />
      </div>
    </div>
  )
}

function LogoutButton() {
  const t = useTranslations('nav')
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isLeaving, setIsLeaving] = useState(false)

  async function logOut() {
    setIsLeaving(true)
    try {
      await createClient().auth.signOut()
      queryClient.clear() // The next person on this device must not see this data.
      router.push('/login')
      router.refresh()
    } catch {
      setIsLeaving(false)
    }
  }

  const Icon = isLeaving ? Loader2 : LogOut
  return (
    <button
      type="button"
      onClick={logOut}
      disabled={isLeaving}
      className={`${row} text-soft hover:bg-[#43202b] hover:text-[#ffc2cf] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush disabled:opacity-60`}
    >
      <Icon size={18} aria-hidden className={`shrink-0 ${isLeaving ? 'animate-spin' : ''}`} />
      {t(isLeaving ? 'loggingOut' : 'logout')}
    </button>
  )
}
