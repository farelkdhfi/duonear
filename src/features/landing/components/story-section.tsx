'use client'

import { useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import { distanceAt, STORY } from '../story-timeline'
import { FluffyPair, useFluffySlot } from './fluffy-stage'
import { StartLink } from './start-link'

type Range = readonly [number, number]

/** A headline block that fades in and out with the scroll position. */
function Scene({ progress, fadeIn, fadeOut, children }: {
  progress: MotionValue<number>
  fadeIn?: Range
  fadeOut?: Range
  children: ReactNode
}) {
  // Browsers can run this on the compositor, which needs offsets within 0 and 1.
  const points = [...(fadeIn ?? [0]), ...(fadeOut ?? [1])]
  const shape = (before: number, shown: number, after: number) => [
    ...(fadeIn ? [before, shown] : [shown]),
    ...(fadeOut ? [shown, after] : [shown]),
  ]
  const opacity = useTransform(progress, points, shape(0, 1, 0))
  const y = useTransform(progress, points, shape(28, 0, -28))
  const [active, setActive] = useState(!fadeIn)
  useMotionValueEvent(opacity, 'change', (value) => setActive(value > 0.5))
  return (
    <motion.div
      style={{ opacity, y }}
      // A faded block must not catch clicks or keyboard focus.
      inert={!active}
      className="absolute inset-x-0 top-[calc(max(14px,env(safe-area-inset-top))+clamp(64px,10svh,104px))] z-10 flex flex-col items-center px-5 text-center"
    >
      {children}
    </motion.div>
  )
}

const headline = 'text-balance text-[clamp(42px,6.4vw,84px)] font-semibold leading-[1] tracking-[-0.045em]'
const lead = 'mt-4 max-w-[46ch] text-balance text-[16px] leading-[1.55] text-[#aaa6ae] sm:text-[18px]'

export function StorySection() {
  const t = useTranslations('landing.story')
  const track = useRef<HTMLElement>(null)
  const slot = useFluffySlot()
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const messages = useTransform(
    scrollYProgress,
    [...STORY.messages.in, ...STORY.messages.out],
    [0, 1, 1, 0],
  )
  const reply = useTransform(
    scrollYProgress,
    [STORY.messages.in[1], STORY.messages.in[1] + 0.06, ...STORY.messages.out],
    [0, 1, 1, 0],
  )
  useMotionValueEvent(scrollYProgress, 'change', (progress) => slot.setDistance(distanceAt(progress)))

  return (
    <section ref={track} className="relative h-[340svh]">
      <div className="sticky top-0 h-svh min-h-[540px] overflow-hidden">
        <Scene progress={scrollYProgress} fadeOut={STORY.hero.out}>
          <h1 className={headline}>
            {t.rich('hero.title', { accent: (chunks) => <span className="text-[#f6b0d0]">{chunks}</span> })}
          </h1>
          <p className={lead}>{t('hero.body')}</p>
          <div className="mt-7">
            <StartLink>{t('hero.cta')}</StartLink>
          </div>
        </Scene>

        <Scene progress={scrollYProgress} fadeIn={STORY.far.in} fadeOut={STORY.far.out}>
          <h2 className={headline}>{t('far.title')}</h2>
          <p className={lead}>{t('far.body')}</p>
        </Scene>

        <Scene progress={scrollYProgress} fadeIn={STORY.close.in}>
          <h2 className={headline}>{t('close.title')}</h2>
          <p className={lead}>{t('close.body')}</p>
        </Scene>

        <FluffyPair slotRef={slot.ref} alt={t('hero.alt')} priority className="inset-x-0 bottom-[8svh] top-[22svh] lg:bottom-0">
          {/* The scene keeps these variables on top of each head. */}
          <Bubble who="pink" opacity={messages}>{t('messages.first')}</Bubble>
          <Bubble who="blue" opacity={reply}>{t('messages.second')}</Bubble>
        </FluffyPair>

        <ScrollHint progress={scrollYProgress}>{t('hero.scroll')}</ScrollHint>
      </div>
    </section>
  )
}

/** Tells first-time visitors that there is more below. Gone after a short scroll. */
function ScrollHint({ progress, children }: { progress: MotionValue<number>; children: ReactNode }) {
  const opacity = useTransform(progress, [0, 0.03], [1, 0])
  const [active, setActive] = useState(true)
  useMotionValueEvent(opacity, 'change', (value) => setActive(value > 0.5))
  return (
    <motion.a
      href="#features"
      style={{ opacity }}
      inert={!active}
      onClick={(event) => {
        event.preventDefault()
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        document.getElementById('features')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
      }}
      className="absolute bottom-[max(6px,env(safe-area-inset-bottom))] left-1/2 z-10 flex min-h-11 w-max max-w-[90vw] -translate-x-1/2 items-center gap-1.5 rounded-full px-4 text-[14px] text-[#c9c5cd] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#f6b0d0]"
    >
      {children}
      <ChevronDown size={16} aria-hidden className="motion-safe:animate-[hint_1.8s_ease-in-out_infinite]" />
    </motion.a>
  )
}

function Bubble({ who, opacity, children }: { who: 'pink' | 'blue'; opacity: MotionValue<number>; children: ReactNode }) {
  const place = who === 'pink'
    ? 'left-[var(--pink-x,22%)] max-sm:left-[clamp(23vw,var(--pink-x,22vw),77vw)] top-[var(--pink-y,30%)] rounded-bl-md bg-[#f6b0d0]'
    : 'left-[var(--blue-x,78%)] max-sm:left-[clamp(23vw,var(--blue-x,78vw),76vw)] top-[var(--blue-y,30%)] rounded-br-md bg-[#b4d8fc]'
  return (
    <motion.p
      style={{ opacity, x: '-50%', y: 'calc(-100% - 10px)' }}
      className={`pointer-events-none absolute z-10 w-max max-w-[44vw] rounded-[22px] px-4 py-2.5 text-[14px] font-medium leading-snug text-[#1d1519] sm:text-[16px] ${place}`}
    >
      {children}
    </motion.p>
  )
}
