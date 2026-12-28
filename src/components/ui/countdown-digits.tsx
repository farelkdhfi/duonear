import { useTranslations } from 'next-intl'
import type { TimeLeft } from '@/lib/time-left'

const units = ['days', 'hours', 'minutes', 'seconds'] as const

export function CountdownDigits({ left, className = '' }: { left: TimeLeft; className?: string }) {
  const t = useTranslations('common.units')
  return (
    // Reading every tick aloud would be noise, so assistive tech skips it.
    <div aria-hidden className={`grid max-w-[620px] grid-cols-4 gap-2 sm:gap-6 ${className}`}>
      {units.map((unit) => (
        <div key={unit}>
          <p className="text-[clamp(38px,7vw,88px)] font-semibold leading-none tracking-[-0.05em] tabular-nums">
            {String(left[unit]).padStart(2, '0')}
          </p>
          <p className="mt-2 text-[13px] text-soft sm:text-[15px]">{t(unit)}</p>
        </div>
      ))}
    </div>
  )
}
