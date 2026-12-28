'use client'

import type { ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { FluffyProvider } from '@/components/fluffy/fluffy-stage'
import { PageFrame } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ErrorState } from '@/components/ui/error-state'
import { useSpace } from '@/features/relationship/space'
import { useCurrentRound } from '../queries'
import { useDrawRealtime } from '../use-draw-realtime'
import { Game } from './game'
import { Lobby } from './lobby'

export function DrawGuessScreen() {
  const t = useTranslations('drawGuess')
  const { relationship } = useSpace()
  const { data: round, isLoading, error, refetch } = useCurrentRound(useLocale())
  useDrawRealtime(relationship.id)
  if (isLoading) return <PageLoader />
  if (error) return <PageFrame><ErrorState title={t('errors.load')} onRetry={refetch} /></PageFrame>
  return <FluffyProvider>{round ? <FullScreen><Game round={round} /></FullScreen> : <Lobby />}</FluffyProvider>
}

/** A game covers the menu, so the drawing gets all the room. */
function FullScreen({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-primary">{children}</div>
}
