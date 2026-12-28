import { useTranslations } from 'next-intl'
import { Meter } from '@/components/ui/meter'
import { SCORE_MAX } from '../schemas'

/** Energy and stress of one check-in. */
export function MoodMeters({ checkin, tone }: { checkin: { energy: number; stress: number }; tone: 'pink' | 'blue' }) {
  const t = useTranslations('checkins.scores')
  return (
    <div className="space-y-2.5">
      {(['energy', 'stress'] as const).map((stat) => (
        <Meter key={stat} label={t(stat)} value={checkin[stat]} max={SCORE_MAX} text={`${checkin[stat]}/${SCORE_MAX}`} tone={tone} />
      ))}
    </div>
  )
}
