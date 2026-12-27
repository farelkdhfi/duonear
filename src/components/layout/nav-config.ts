import {
  BookHeart, CalendarDays, HeartHandshake, Home, Hourglass, ListChecks, MessagesSquare,
  NotebookPen, Palette, Scale, Sparkles, Target, User2, type LucideIcon,
} from 'lucide-react'

/** Every page in the menu. The desktop and phone menus both read this list. */
export const navItems = {
  overview: { href: '/dashboard', icon: Home },
  assistant: { href: '/ai-assistant', icon: Sparkles },
  checkin: { href: '/check-in', icon: HeartHandshake },
  planner: { href: '/planner', icon: CalendarDays },
  goals: { href: '/goals', icon: Target },
  countdown: { href: '/countdown', icon: Hourglass },
  notes: { href: '/notes', icon: NotebookPen },
  qna: { href: '/qna', icon: MessagesSquare },
  debates: { href: '/debates', icon: Scale },
  'draw&guess': { href: '/draw-guess', icon: Palette },
  wrapped: { href: '/wrapped', icon: BookHeart },
  activities: { href: '/activities', icon: ListChecks },
  profile: { href: '/profile', icon: User2 },
} satisfies Record<string, { href: string; icon: LucideIcon }>

export type NavItemKey = keyof typeof navItems

export const navGroups: { title?: 'together' | 'play' | 'you'; items: NavItemKey[] }[] = [
  { items: ['overview', 'assistant'] },
  { title: 'together', items: ['checkin', 'planner', 'goals', 'countdown', 'notes'] },
  { title: 'play', items: ['qna', 'debates', 'draw&guess'] },
  { title: 'you', items: ['wrapped', 'activities', 'profile'] },
]

export const isActivePath = (pathname: string | null, href: string) =>
  pathname === href || !!pathname?.startsWith(`${href}/`)
