import { useTranslations } from 'next-intl'
import { Check, Minus } from 'lucide-react'
import { features, LIMITS } from '../plans'
import type { SubscriptionPlanType } from '../types'

/** What a plan gives you, always in the same order so plans compare row by row. */
export function FeatureList({ plan }: { plan: SubscriptionPlanType }) {
  const t = useTranslations('subscription')
  return (
    <ul className="@container divide-y divide-white/[0.08]">
      {features.map((feature) => {
        const limit = LIMITS[plan][feature]
        const isMissing = limit === 0
        const Icon = isMissing ? Minus : Check
        return (
          <li key={feature} className={`flex items-start gap-3 py-3 text-[15px] leading-[1.4] ${isMissing ? 'text-faint' : ''}`}>
            <Icon size={17} aria-hidden className="mt-0.5 shrink-0" />
            {/* In a narrow card the limit moves below the name, so neither breaks into pieces. */}
            <span className="flex min-w-0 flex-1 flex-col justify-between gap-x-3 @min-[240px]:flex-row">
              <span>{t(`features.${feature}.name`)}</span>
              <span className="font-medium tabular-nums @min-[240px]:shrink-0 @min-[240px]:text-right">
                {limit === null ? t('unlimited')
                  : isMissing ? t('missing')
                  // Paid plans can also pick any colour themselves.
                  : feature === 'shareCards' && plan !== 'free' ? t('features.shareCards.custom', { count: limit })
                  : t(`features.${feature}.limit`, { count: limit })}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
