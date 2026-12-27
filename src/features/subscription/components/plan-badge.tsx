'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useHydrated } from '../use-hydrated'
import { Crown, Sparkles, AlertTriangle, ChevronRight } from 'lucide-react'
import { useMySubscription } from '../queries'
import {
  getActivePlanType,
  isOnTrial,
  isNearingExpiry,
  getDaysUntilExpiry,
} from '../utils'

const looks = {
  free: { card: 'bg-white/[0.06] hover:bg-white/10', icon: 'bg-white/10 text-white' },
  active: { card: 'bg-surface-pink hover:bg-[#3a2430]', icon: 'bg-blush text-ink' },
  ending: { card: 'bg-[#33291a] hover:bg-[#40331f]', icon: 'bg-[#f5cf8e] text-ink' },
}

interface PlanBadgeProps {
  onNavigate?: () => void
}

export function PlanBadge({ onNavigate }: PlanBadgeProps) {
  const t = useTranslations('featureUi')

  const { data: subscription, isLoading } = useMySubscription()

  const hydrated = useHydrated()

  if (!hydrated || isLoading) return null

  const planType = getActivePlanType(subscription ?? null)
  const trial = isOnTrial(subscription ?? null)
  const daysLeft = getDaysUntilExpiry(subscription ?? null)
  const isPaid = planType === 'plus' || planType === 'pro'
  const isEnding = (trial || isPaid) && isNearingExpiry(subscription ?? null)

  const planName = { free: 'Free', plus: 'Plus', pro: 'Pro' }[planType]
  const view = isEnding
    ? {
        look: 'ending' as const,
        icon: AlertTriangle,
        name: trial ? 'Trial' : planName,
        note: daysLeft === 0 ? t('endsToday') : t('daysLeft', { days: daysLeft ?? 0 }),
      }
    : trial
      ? { look: 'active' as const, icon: Sparkles, name: 'Trial', note: t('trialActive') }
      : isPaid
        ? {
            look: 'active' as const,
            icon: planType === 'pro' ? Crown : Sparkles,
            name: 'DUONEAR+',
            note: t(planType === 'pro' ? 'proActive' : 'plusActive'),
          }
        : { look: 'free' as const, icon: Sparkles, name: 'Free', note: t('upgradeToUnlockMore') }

  return (
    <Link
      href="/subscription"
      onClick={onNavigate}
      className={`group flex items-center gap-3 rounded-[24px] p-3 transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush ${looks[view.look].card}`}
    >
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${looks[view.look].icon}`}>
        <view.icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-tight text-white">{view.name}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-soft">{view.note}</span>
      </span>
      <ChevronRight size={16} aria-hidden className="shrink-0 text-soft transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  )
}
