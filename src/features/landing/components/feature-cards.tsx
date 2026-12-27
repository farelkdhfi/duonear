'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import happy from '@/assets/emoticon/happy-fluffy.webp'
import neutral from '@/assets/emoticon/neutral-fluffy.webp'
import sad from '@/assets/emoticon/sad-fluffy.webp'
import stressed from '@/assets/emoticon/stressed-fluffy.webp'
import tired from '@/assets/emoticon/tired-fluffy.webp'
import { Reveal } from './reveal'

const surfaces = {
  pink: 'bg-[#2e1c26]',
  blue: 'bg-[#172534]',
  plain: 'bg-[#1b1a1d]',
}

function Card({ name, surface = 'plain', className = '', children }: {
  name: string
  surface?: keyof typeof surfaces
  className?: string
  children: ReactNode
}) {
  const t = useTranslations(`landing.features.${name}` as 'landing.features.countdown')
  return (
    <Reveal className={`flex min-w-0 flex-col justify-between gap-8 rounded-[32px] p-6 sm:p-8 ${surfaces[surface]} ${className}`}>
      <div>
        <h3 className="text-[22px] font-semibold tracking-[-0.02em] sm:text-[24px]">{t('title')}</h3>
        <p className="mt-2 max-w-[42ch] text-[15px] leading-[1.55] text-[#b3aeb7] sm:text-[16px]">{t('body')}</p>
      </div>
      {children}
    </Reveal>
  )
}

const DAY = 86_400
// The sample moment: 17 days, 4 hours, 23 minutes and 59 seconds away.
const SAMPLE_SECONDS = 17 * DAY + 4 * 3600 + 23 * 60 + 59

export function CountdownCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.countdown')
  const [left, setLeft] = useState(SAMPLE_SECONDS)
  useEffect(() => {
    const timer = setInterval(() => setLeft((value) => (value > 1 ? value - 1 : SAMPLE_SECONDS)), 1000)
    return () => clearInterval(timer)
  }, [])
  const units = [
    ['days', Math.floor(left / DAY)],
    ['hours', Math.floor((left % DAY) / 3600)],
    ['minutes', Math.floor((left % 3600) / 60)],
    ['seconds', left % 60],
  ] as const
  return (
    <Card name="countdown" surface="pink" className={className}>
      <div>
        <p className="text-[15px] font-medium text-[#f6b0d0] sm:text-[16px]">{t('event')}</p>
        {/* Reading every tick aloud would be noise, so assistive tech skips it. */}
        <div aria-hidden className="mt-3 grid max-w-[620px] grid-cols-4 gap-2 sm:gap-6">
          {units.map(([unit, value]) => (
            <div key={unit}>
              <p className="text-[clamp(38px,7vw,88px)] font-semibold leading-none tracking-[-0.05em] tabular-nums">
                {String(value).padStart(2, '0')}
              </p>
              <p className="mt-2 text-[13px] text-[#b3aeb7] sm:text-[15px]">{t(unit)}</p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function QnaCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.qna')
  const [answered, setAnswered] = useState(false)
  return (
    <Card name="qna" surface="blue" className={className}>
      <div>
        <p className="text-[19px] font-medium leading-snug tracking-[-0.01em]">{t('question')}</p>
        <div className="mt-4 rounded-[20px] rounded-bl-md bg-[#b4d8fc] px-4 py-3 text-[15px] leading-snug text-[#131c26]">
          <span aria-hidden={!answered} className={`block transition duration-500 ${answered ? '' : 'select-none blur-[7px]'}`}>
            {t('answer')}
          </span>
          {!answered && <span className="sr-only">{t('locked')}</span>}
        </div>
        <button
          type="button"
          onClick={() => setAnswered(!answered)}
          className="mt-3 h-11 rounded-full bg-white/10 px-5 text-[14px] font-medium transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4d8fc]"
        >
          {answered ? t('hide') : t('reveal')}
        </button>
      </div>
    </Card>
  )
}

const moods = [
  ['happy', happy],
  ['neutral', neutral],
  ['tired', tired],
  ['sad', sad],
  ['stressed', stressed],
] as const

export function MoodCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.mood')
  const tm = useTranslations('checkins.moods')
  const [mood, setMood] = useState<(typeof moods)[number][0]>('happy')
  return (
    <Card name="mood" className={className}>
      <div>
        <p aria-live="polite" className="text-[15px] text-[#b3aeb7] sm:text-[16px]">
          {t.rich('today', { mood: tm(mood), strong: (chunks) => <span className="font-semibold text-white">{chunks}</span> })}
        </p>
        <div role="group" aria-label={t('title')} className="mt-4 flex items-end gap-1.5 sm:gap-4">
          {moods.map(([name, image]) => (
            <button
              key={name}
              type="button"
              aria-label={tm(name)}
              aria-pressed={mood === name}
              onClick={() => setMood(name)}
              className="min-w-0 flex-1 rounded-full transition duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f6b0d0] aria-[pressed=false]:scale-[0.78] aria-[pressed=false]:opacity-55 aria-[pressed=false]:hover:opacity-90"
            >
              <Image src={image} alt="" sizes="(min-width: 1024px) 130px, 18vw" className="h-auto w-full" />
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function SavingsCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.savings')
  return (
    <Card name="savings" surface="pink" className={className}>
      <div>
        <p className="text-[15px] font-medium text-[#f6b0d0]">{t('goal')}</p>
        <p className="mt-1 text-[32px] font-semibold leading-tight tracking-[-0.03em] tabular-nums">{t('saved')}</p>
        <p className="text-[14px] text-[#b3aeb7]">{t('target')}</p>
        {/* 700,000 and 550,000 out of 2,000,000. */}
        <div aria-hidden className="mt-4 flex h-3.5 gap-[3px] overflow-hidden rounded-full bg-white/10">
          <motion.span className="rounded-full bg-[#f6b0d0]" initial={{ width: 0 }} whileInView={{ width: '35%' }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.2 }} />
          <motion.span className="rounded-full bg-[#9ccbfb]" initial={{ width: 0 }} whileInView={{ width: '27.5%' }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.5 }} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-[#d2cdd5]">
          <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#f6b0d0]" />{t('you')}</li>
          <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#9ccbfb]" />{t('partner')}</li>
        </ul>
      </div>
    </Card>
  )
}

const plans = ['first', 'second', 'third'] as const

export function PlannerCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.planner')
  return (
    <Card name="planner" className={className}>
      <ul className="space-y-2.5">
        {plans.map((plan, i) => (
          <li key={plan} className="flex items-center gap-4 rounded-[20px] bg-white/[0.06] p-3">
            <span className={`grid h-13 w-13 shrink-0 place-content-center rounded-[14px] text-center text-[#1d1519] ${i === 2 ? 'bg-[#f6b0d0]' : 'bg-[#e9e4ea]'}`}>
              <span className="text-[12px] font-medium leading-none">{t(`${plan}.day`)}</span>
              <span className="mt-1 text-[20px] font-semibold leading-none">{t(`${plan}.date`)}</span>
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-medium leading-snug">{t(`${plan}.title`)}</span>
              <span className="text-[14px] text-[#b3aeb7]">{t(`${plan}.time`)}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// A cat in a few strokes, drawn one after the other.
const strokes = [
  'M70 118 C58 92 60 60 70 34 L96 56 C112 50 128 50 144 56 L170 34 C180 60 182 92 170 118 C158 142 82 142 70 118 Z',
  'M98 88 L98 96',
  'M142 88 L142 96',
  'M114 106 C117 111 120 111 120 106 C120 111 123 111 126 106',
  'M84 106 L48 100',
  'M84 114 L50 120',
  'M156 106 L192 100',
  'M156 114 L190 120',
]

export function DrawCard({ className }: { className?: string }) {
  const t = useTranslations('landing.features.draw')
  return (
    <Card name="draw" surface="blue" className={className}>
      <div className="grid items-end gap-4 sm:grid-cols-[1.4fr_1fr]">
        <motion.svg
          viewBox="20 16 200 140"
          aria-hidden
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.5 }}
          transition={{ staggerChildren: 0.28, delayChildren: 0.2 }}
          className="w-full rounded-[20px] bg-[#f3f0f4]"
        >
          {strokes.map((d) => (
            <motion.path
              key={d}
              d={d}
              fill="none"
              stroke="#24324a"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              variants={{ hidden: { pathLength: 0, opacity: 0 }, shown: { pathLength: 1, opacity: 1, transition: { duration: 0.6, opacity: { duration: 0.01 } } } }}
            />
          ))}
        </motion.svg>
        <div>
          <p aria-hidden className="text-[24px] font-semibold tracking-[0.12em]">{t('clue')}</p>
          <p className="mt-2 inline-block rounded-[18px] rounded-bl-md bg-[#f6b0d0] px-4 py-2 text-[15px] font-medium text-[#1d1519]">{t('guess')}</p>
        </div>
      </div>
    </Card>
  )
}
