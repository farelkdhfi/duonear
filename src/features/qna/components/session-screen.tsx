'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import curious from '@/assets/fluffy/blue-curious.webp'
import { PageFrame, BackLink } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ButtonLink } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { useSpace } from '@/features/relationship/space'
import { getQnaErrorKey } from '../errors'
import { useActiveSession, useSessionDetail } from '../queries'
import { useQnaRealtime } from '../use-qna-realtime'
import { OpenQuestion } from './open-question'
import { Reveal } from './reveal'

export function SessionScreen() {
  const t = useTranslations('qna')
  const { relationship } = useSpace()
  const { data: active, isLoading, error, refetch } = useActiveSession()
  // A session stops being active the moment both have answered. Remembering
  // the last one is how this page knows whose answers to show.
  const [lastId, setLastId] = useState<string | null>(null)
  if (active && active.session_id !== lastId) setLastId(active.session_id)
  const finished = useSessionDetail(!active && lastId ? lastId : undefined)
  useQnaRealtime(relationship.id)

  if (isLoading || finished.isLoading) return <PageLoader />
  const failure = error ?? finished.error
  return (
    <PageFrame>
      <BackLink href="/qna" label={t('menu.title')} />
      {active ? <OpenQuestion session={active} />
        : finished.data?.status === 'completed' ? <Reveal session={finished.data} />
        : failure ? <ErrorState title={t(`errors.${getQnaErrorKey(failure)}`)} onRetry={error ? refetch : finished.refetch} />
        : (
          <EmptyState
            stacked
            image={curious}
            title={t('session.endedTitle')}
            description={t('session.endedBody')}
            action={<ButtonLink href="/qna">{t('session.backCta')}</ButtonLink>}
          />
        )}
    </PageFrame>
  )
}
