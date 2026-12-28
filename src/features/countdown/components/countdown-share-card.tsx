import { useFormatter, useTranslations } from 'next-intl'
import duo from '@/assets/fluffy/duo-large.webp'
import { useSpace } from '@/features/relationship/space'
import { useTemplatePreference } from '@/features/share-template/queries'
import { getCustomGradientStyle, resolveTemplateColors } from '@/features/share-template/utils'
import type { TimeLeft } from '@/lib/time-left'
import type { MeetupCountdown } from '../types'

/** A 360 by 640 card that becomes a 1080 by 1920 picture, so all sizes are fixed. */
export function CountdownShareCard({ countdown, left }: { countdown: MeetupCountdown; left: TimeLeft }) {
  const t = useTranslations('countdown')
  const tu = useTranslations('common.units')
  const format = useFormatter()
  const { relationship, partner, you } = useSpace()
  const { data: preference = null } = useTemplatePreference(relationship.id)
  const custom = getCustomGradientStyle(preference)
  const { gradientClass } = resolveTemplateColors(preference)
  const places = [countdown.location_user_a_text, countdown.location_user_b_text].filter(Boolean)
  return (
    <div style={custom} className={`flex size-full flex-col overflow-hidden text-white ${custom ? '' : `bg-linear-to-br ${gradientClass}`}`}>
      <div className="flex size-full flex-col bg-black/20 px-7 pt-9 text-center [text-shadow:0_1px_10px_rgb(0_0_0/0.25)]">
        <p className="text-[15px] font-medium">{partner.name} & {you.name}</p>
        <h3 className="mt-3 line-clamp-2 break-words text-[27px] font-semibold leading-[1.1] tracking-[-0.035em]">{countdown.title}</h3>
        <p className="mt-8 text-[124px] font-semibold leading-[0.85] tracking-[-0.06em] tabular-nums">{left.days}</p>
        <p className="mt-4 text-[20px] font-medium">{t('share.daysLeft')}</p>
        <p className="mt-1.5 text-[14px]">{t('share.rest', { hours: left.hours, minutes: left.minutes, hoursLabel: tu('hours'), minutesLabel: tu('minutes') })}</p>
        <p className="mt-6 text-[15px] font-medium">
          {format.dateTime(new Date(countdown.meetup_date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        {(countdown.location || places.length === 2) && (
          <p className="mt-1 line-clamp-1 text-[14px]">{countdown.location ?? places.join(' → ')}</p>
        )}
        {/* A plain image, because the picture is drawn from this markup. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={duo.src} alt="" className="mx-auto mt-auto w-[250px]" />
        <p className="pb-6 pt-3 text-[13px] font-semibold tracking-wide">duonear.com</p>
      </div>
    </div>
  )
}
