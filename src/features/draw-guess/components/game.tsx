'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { X } from 'lucide-react'
import curious from '@/assets/fluffy/pink-hello.webp'
import { ButtonLink } from '@/components/ui/button'
import { useSpace } from '@/features/relationship/space'
import { useExpireDrawRound } from '../queries'
import type { DrawRound } from '../types'
import { useRoundTimer } from '../use-round-timer'
import { Clue } from './clue'
import DrawCanvas from './draw-canvas'
import { Guesses } from './guesses'
import { RoundResult } from './round-result'
import { WordPicker } from './word-picker'

const ROUND_SECONDS = 60
const HURRY_SECONDS = 15

export function Game({ round }: { round: DrawRound }) {
  const t = useTranslations('drawGuess')
  const { personOf } = useSpace()
  const expire = useExpireDrawRound()
  const isDrawing = round.status === 'drawing'
  const { remainingMs, remainingSeconds } = useRoundTimer({
    endsAt: round.ends_at,
    serverNow: round.server_now,
    enabled: isDrawing,
    onExpire: () => expire.mutate(round.round_id),
  })
  const drawer = personOf(round.drawer_id)
  const title = !isDrawing ? null
    : !round.is_drawer ? t('game.partnerDraws', { name: drawer.name })
    : round.secret_word ? t('game.drawThis', { word: round.secret_word }) : t('game.youDraw')
  return (
    <div className="mx-auto flex min-h-full w-full max-w-[1320px] flex-col px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] sm:px-5">
      <header className="flex items-center gap-3 pb-3">
        <ButtonLink href="/dashboard" variant="quiet" size="icon" aria-label={t('game.leave')}><X size={18} aria-hidden /></ButtonLink>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] leading-tight text-soft">{t('game.round', { number: round.round_number })}</p>
          {title && <h1 className="truncate text-[20px] font-semibold leading-tight tracking-[-0.025em] sm:text-[24px]">{title}</h1>}
        </div>
        {isDrawing && <Timer seconds={remainingSeconds ?? ROUND_SECONDS} share={remainingMs === null ? 1 : remainingMs / (ROUND_SECONDS * 1000)} />}
      </header>

      {round.status === 'choosing' ? (
        <main className="my-auto py-8">
          {round.is_drawer ? <WordPicker roundId={round.round_id} /> : (
            <div className="mx-auto max-w-[420px] text-center">
              <Image src={curious} alt="" sizes="160px" draggable={false} className="mx-auto h-auto w-40 select-none motion-safe:animate-[bob_3s_ease-in-out_infinite]" />
              <h1 className="mt-6 text-balance text-[28px] font-semibold leading-tight tracking-[-0.035em]">{t('game.partnerChooses', { name: drawer.name })}</h1>
              <p className="mt-2 text-[16px] leading-[1.5] text-soft">{t('game.getReady')}</p>
            </div>
          )}
        </main>
      ) : (
        <main className="grid flex-1 content-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
          {/* The drawing takes all the height there is, next to the header and the tools. */}
          <div className={`mx-auto w-full ${round.is_drawer && isDrawing ? 'lg:max-w-[calc((100dvh-168px)*4/3)]' : 'lg:max-w-[calc((100dvh-100px)*4/3)]'}`}>
            <DrawCanvas roundId={round.round_id} isDrawer={round.is_drawer} locked={!isDrawing} />
          </div>
          {isDrawing ? (
            <aside className="space-y-4">
              {!round.is_drawer && <Clue roundId={round.round_id} />}
              <Guesses roundId={round.round_id} canGuess={!round.is_drawer} />
            </aside>
          ) : <aside className="max-lg:order-first"><RoundResult round={round} /></aside>}
        </main>
      )}
    </div>
  )
}

const RADIUS = 21
const LENGTH = 2 * Math.PI * RADIUS

function Timer({ seconds, share }: { seconds: number; share: number }) {
  const t = useTranslations('drawGuess.game')
  const isHurry = seconds <= HURRY_SECONDS
  return (
    <div role="timer" aria-label={t('secondsLeft', { count: seconds })} className={`relative grid size-14 shrink-0 place-items-center ${isHurry ? 'text-[#ff9db2] motion-safe:animate-heartbeat' : 'text-white'}`}>
      <svg viewBox="0 0 50 50" fill="none" strokeWidth="5" strokeLinecap="round" aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx="25" cy="25" r={RADIUS} className="stroke-white/10" />
        <circle cx="25" cy="25" r={RADIUS} stroke="currentColor" strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - share)} className="transition-[stroke-dashoffset] duration-300 ease-linear" />
      </svg>
      <span className="text-[17px] font-semibold tabular-nums">{seconds}</span>
    </div>
  )
}
