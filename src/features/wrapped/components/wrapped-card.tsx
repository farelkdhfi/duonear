import type { ReactNode } from 'react'
import type { StaticImageData } from 'next/image'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import duo from '@/assets/fluffy/duo-large.webp'
import { moodImages } from '@/components/fluffy/mood-image'
import { TierIcon } from '@/features/screen-time/components/tier-icon'
import { formatHours } from '@/features/screen-time/tiers'
import { useIconStyle } from '@/features/screen-time/use-icon-style'
import { useRupiah } from '@/lib/use-rupiah'
import { DEFAULT_COLORS, WRAPPED_THEMES, type WrappedTheme } from '../themes'
import type { WrappedTemplateId } from '../types'
import type { Story } from '../use-story'

export const CARD = { width: 360, height: 640 }

export interface CardChoices {
  templateId: WrappedTemplateId
  parts: Record<StoryPart, boolean>
  colors?: { primary: string; secondary: string }
}

export const storyParts = ['mood', 'screenTime', 'meetups', 'goals'] as const
export type StoryPart = (typeof storyParts)[number]

interface Fact {
  id: StoryPart
  label: string
  value: string
  detail?: string
  picture?: ReactNode
}

/** A 360 by 640 card that becomes a 1080 by 1920 picture, so all sizes are fixed. */
export function WrappedCard({ name, story, templateId, parts, colors = DEFAULT_COLORS }: CardChoices & { name: string; story: Story }) {
  const t = useTranslations('wrapped.card')
  const format = useFormatter()
  const theme = WRAPPED_THEMES[templateId]
  const facts = useFacts(story).filter((fact) => parts[fact.id])
  const isCentred = theme.align === 'center'
  const background = templateId === 'bold' ? { backgroundImage: `linear-gradient(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.12)), linear-gradient(150deg, ${colors.primary}, ${colors.secondary})` } : undefined
  return (
    <div style={background} className={`relative flex size-full flex-col overflow-hidden px-7 pb-6 pt-8 ${isCentred ? 'text-center' : ''} ${theme.card}`}>
      {theme.stars && <Stars />}
      {theme.characters === 'top' && <Characters className="mb-2" />}
      <div className={theme.layout === 'single' ? 'my-auto' : ''}>
        <p className="line-clamp-2 break-words text-[22px] font-semibold leading-[1.15] tracking-[-0.03em]">{name}</p>
        {story.milestone && <p className={`mt-1 text-[14px] ${theme.muted}`}>{story.milestone}</p>}
        <p className={`mt-5 text-[104px] leading-[0.82] tracking-[-0.065em] tabular-nums ${theme.days}`}>{format.number(story.days)}</p>
        <p className={`mt-4 text-[17px] font-medium leading-[1.3] ${theme.muted}`}>{t('days')}</p>
        {theme.layout === 'single' && facts.length > 0 && <Single fact={facts.at(-1)!} theme={theme} />}
      </div>
      {theme.layout === 'tiles' && facts.length > 0 && <Tiles facts={facts} theme={theme} />}
      {theme.layout === 'lines' && <Lines facts={facts} theme={theme} />}
      {theme.characters === 'bottom' && <Characters className="mt-3" />}
      <p className={`pt-3 text-[13px] font-semibold tracking-wide ${theme.characters === 'bottom' ? '' : 'mt-auto'} ${theme.characters === 'bottom' ? 'text-center' : ''}`}>duonear.com</p>
    </div>
  )
}

function useFacts(story: Story): Fact[] {
  const t = useTranslations('wrapped.card')
  const tm = useTranslations('checkins.moods')
  const locale = useLocale()
  const format = useFormatter()
  const { rupiah } = useRupiah()
  const { style } = useIconStyle()
  const { mood, screenTime, meetups, goals } = story
  const facts: (Fact | null)[] = [
    mood && {
      id: 'mood',
      label: t('mood'),
      value: tm(mood.mood),
      detail: t('moodDetail', { count: mood.count, total: mood.total }),
      picture: <Picture image={moodImages.pink[mood.mood]} />,
    },
    screenTime && {
      id: 'screenTime',
      label: t('screenTime'),
      value: formatHours(screenTime.totalSeconds, locale),
      detail: screenTime.tierName,
      picture: <TierIcon level={screenTime.tierLevel} theme={style.theme ?? screenTime.iconTheme} color={style.color} size={34} />,
    },
    meetups && {
      id: 'meetups',
      label: t('meetups'),
      value: t('meetupsValue', { count: meetups.totalMeetups }),
      detail: meetups.totalDistanceKm > 0 ? t('meetupsDetail', { km: format.number(Math.round(meetups.totalDistanceKm)) }) : undefined,
    },
    goals && {
      id: 'goals',
      label: t('goals'),
      value: rupiah(goals.totalSavedAllGoals),
      detail: t('goalsDetail', { count: goals.totalGoalsCount }),
    },
  ]
  return facts.filter((fact) => fact !== null)
}

/** Long amounts get smaller, because the card can't grow. */
const valueSize = (value: string, width: number) => ({ fontSize: Math.min(24, Math.floor(width / (value.length * 0.56))) })

function Tiles({ facts, theme }: { facts: Fact[]; theme: WrappedTheme }) {
  return (
    <ul className="mt-6 grid grid-cols-2 gap-2 text-left">
      {facts.map((fact, index) => {
        const isWide = facts.length % 2 === 1 && index === facts.length - 1
        return (
          <li key={fact.id} className={`relative flex min-h-[92px] flex-col justify-center px-3.5 py-3 ${theme.tile} ${isWide ? 'col-span-2' : ''}`}>
            <p className={`text-[13px] font-medium leading-tight ${theme.muted}`}>{fact.label}</p>
            <p style={valueSize(fact.value, isWide ? 270 : fact.picture ? 100 : 124)} className="mt-1.5 whitespace-nowrap font-semibold leading-[1.1] tracking-[-0.035em]">{fact.value}</p>
            {fact.detail && <p className={`mt-1 line-clamp-1 text-[13px] leading-tight ${theme.muted}`}>{fact.detail}</p>}
            {fact.picture && <span className="absolute right-2 top-2">{fact.picture}</span>}
          </li>
        )
      })}
    </ul>
  )
}

function Lines({ facts, theme }: { facts: Fact[]; theme: WrappedTheme }) {
  return (
    <ul className="mt-auto">
      {facts.map((fact) => (
        <li key={fact.id} className={`flex items-baseline justify-between gap-4 border-t py-4 ${theme.tile}`}>
          <span className={`text-[14px] leading-tight ${theme.muted}`}>{fact.label}</span>
          <span className="text-right">
            <span style={valueSize(fact.value, 190)} className="block whitespace-nowrap font-semibold leading-[1.1] tracking-[-0.035em]">{fact.value}</span>
            {fact.detail && <span className={`mt-1 block text-[13px] leading-tight ${theme.muted}`}>{fact.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Single({ fact, theme }: { fact: Fact; theme: WrappedTheme }) {
  return (
    <div className="mx-auto mt-14 max-w-[260px] border-t border-black/15 pt-7">
      <p className={`text-[14px] ${theme.muted}`}>{fact.label}</p>
      <p style={{ fontSize: Math.min(34, valueSize(fact.value, 330).fontSize + 10) }} className="mt-2 whitespace-nowrap font-light leading-[1.1] tracking-[-0.03em]">{fact.value}</p>
      {fact.detail && <p className={`mt-2 text-[14px] ${theme.muted}`}>{fact.detail}</p>}
    </div>
  )
}

/** Takes whatever height is left, so the card is full with one fact as well as with four. */
function Characters({ className }: { className: string }) {
  // Plain images here and below, because the picture is drawn from this markup.
  return (
    <div className={`relative min-h-0 flex-1 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={duo.src} alt="" className="absolute inset-0 size-full object-contain" />
    </div>
  )
}

function Picture({ image }: { image: StaticImageData }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.src} alt="" className="w-[34px]" />
}

const stars = [[92, 18, 1.4], [226, 24, 2.2], [262, 78, 1.4], [318, 44, 1.8], [336, 128, 1.4], [292, 176, 2], [238, 142, 1.3], [326, 232, 1.6], [186, 96, 1.2]]

function Stars() {
  return (
    <svg viewBox="0 0 360 640" aria-hidden className="absolute inset-0 fill-white">
      {stars.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} opacity={0.35 + r / 4} />)}
    </svg>
  )
}
