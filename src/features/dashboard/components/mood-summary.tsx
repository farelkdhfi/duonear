import { useTranslations } from 'next-intl'
import { Meter } from '@/components/ui/meter'
import { Skeleton } from '@/components/ui/skeleton'
import type { DailyCheckin } from '@/features/checkins/types'

const MAX_SCORE = 10

/** One person's mood, energy, and stress on the chosen day. */
export function MoodSummary({ name, tone, checkin, isToday, isLoading }: {
  name: string
  tone: 'pink' | 'blue'
  checkin: DailyCheckin | null
  isToday: boolean
  isLoading: boolean
}) {
  const t = useTranslations('dashboard.checkin')
  const tm = useTranslations('checkins.moods')
  return (
    <div className="mx-auto w-full max-w-[210px] self-start lg:self-center">
      <h2 className="truncate text-[15px] text-soft">{name}</h2>
      {isLoading ? (
        <Skeleton className="mx-auto mt-2 h-6 w-24" />
      ) : checkin ? (
        <>
          <p className={`text-[22px] font-semibold tracking-[-0.02em] ${tone === 'pink' ? 'text-blush' : 'text-mist'}`}>{tm(checkin.mood)}</p>
          <div className="mt-3 space-y-2.5">
            {(['energy', 'stress'] as const).map((stat) => (
              <Meter key={stat} label={t(stat)} value={checkin[stat]} max={MAX_SCORE} text={`${checkin[stat]}/${MAX_SCORE}`} tone={tone} />
            ))}
          </div>
        </>
      ) : (
        <p className="mt-0.5 text-[17px] font-medium">{t(isToday ? 'notYet' : 'none')}</p>
      )}
    </div>
  )
}
