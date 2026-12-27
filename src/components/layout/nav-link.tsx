'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useMyRelationshipDetails } from '@/features/relationship/queries'
import { isActivePath, navItems, type NavItemKey } from './nav-config'

/** The menu opens once both people have joined. */
export function useSpaceStatus() {
  const { data } = useMyRelationshipDetails()
  const isOpen = (data?.members?.length ?? 0) >= 2
  return { isOpen, isWaiting: !!data && !isOpen }
}

/** A menu link that cannot be used until the shared space is open. */
export function NavLink({ item, className, onNavigate, children }: {
  item: NavItemKey
  className: string
  onNavigate?: () => void
  children: ReactNode
}) {
  const pathname = usePathname()
  const { isOpen } = useSpaceStatus()
  const { href } = navItems[item]
  if (!isOpen) {
    return <span aria-disabled className={`cursor-not-allowed opacity-45 ${className}`}>{children}</span>
  }
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActivePath(pathname, href) ? 'page' : undefined}
      className={`focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush ${className}`}
    >
      {children}
    </Link>
  )
}
