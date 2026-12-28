import { useTranslations } from 'next-intl'
import { Check, Minus } from 'lucide-react'
import { features, LIMITS } from '../plans'
import type { SubscriptionPlanType } from '../types'

/** What a plan gives you, always in the same order so plans compare row by row. */
export function FeatureList({ plan }: { plan: SubscriptionPlanType }) {
  const t = useTranslations('subscription')
  return (
    <ul className="divide-y divide-white/[0.08]">
      {features.map((feature) => {
        const limit = LIMITS[plan][feature]
        const isMissing = limit === 0
        const Icon = isMissing ? Minus : Check
        return (
          <li key={feature} className={`flex items-start gap-3 py-3 text-[15px] leading-[1.4] ${isMissing ? 'text-faint' : ''}`}>
            <Icon size={17} aria-hidden className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">{t(`features.${feature}.name`)}</span>
            <span className="shrink-0 text-right font-medium tabular-nums">
              {limit === null ? t('unlimited')
                : isMissing ? t('missing')
                // Paid plans can also pick any colour themselves.
                : feature === 'shareCards' && plan !== 'free' ? t('features.shareCards.custom', { count: limit })
                : t(`features.${feature}.limit`, { count: limit })}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
