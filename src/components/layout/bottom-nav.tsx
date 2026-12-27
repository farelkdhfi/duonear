'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Menu } from 'lucide-react'
import duo from '@/assets/fluffy/duo.webp'
import { navItems, type NavItemKey } from './nav-config'
import { NavLink } from './nav-link'

const tab = 'flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] text-[12px] font-medium text-faint transition duration-200 active:scale-95 aria-[current=page]:text-white'

function Tab({ item }: { item: NavItemKey }) {
  const t = useTranslations('nav.items')
  const Icon = navItems[item].icon
  return (
    <NavLink item={item} className={`group ${tab}`}>
      <Icon size={21} aria-hidden className="group-aria-[current=page]:text-blush" />
      <span className="max-w-full truncate">{t(item)}</span>
    </NavLink>
  )
}

/** The bar at the bottom of the phone layout. */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const t = useTranslations('nav')
  return (
    <nav
      aria-label={t('shortcuts')}
      className="fixed inset-x-0 bottom-0 z-50 bg-linear-to-t from-primary from-60% to-transparent px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-6 md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch rounded-[26px] bg-[#232126] px-1.5">
        <Tab item="overview" />
        <Tab item="planner" />
        <NavLink item="assistant" className={tab}>
          <span className="relative h-[21px] w-[78px]">
            <Image src={duo} alt="" sizes="78px" draggable={false} className="absolute -bottom-0.5 left-0 h-auto w-full" />
          </span>
          <span>{t('assistantShort')}</span>
        </NavLink>
        <Tab item="goals" />
        <button type="button" onClick={onMore} aria-haspopup="dialog" className={`${tab} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush`}>
          <Menu size={21} aria-hidden />
          {t('more')}
        </button>
      </div>
    </nav>
  )
}
