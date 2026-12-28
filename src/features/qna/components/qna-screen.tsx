'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import duo from '@/assets/fluffy/duo.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Segmented } from '@/components/ui/segmented'
import { useSpace } from '@/features/relationship/space'
import { getQnaErrorKey } from '../errors'
import { useActiveSession, useStartedQnaThisVisit } from '../queries'
import { useQnaRealtime } from '../use-qna-realtime'
import { CategoryGrid } from './category-grid'
import { QnaHistory } from './qna-history'

export function QnaScreen() {
  const t = useTranslations('qna')
  const { relationship, partner } = useSpace()
  const session = useActiveSession()
  const startedHere = useStartedQnaThisVisit()
  const [tab, setTab] = useState<'topics' | 'history'>('topics')
  useQnaRealtime(relationship.id)

  if (session.isLoading) return <PageLoader />
  // A session you just started opens by itself, so there is no need to offer it.
  const active = startedHere ? null : session.data
  const partnerWaits = active?.partner_has_answered && !active.my_answer
  return (
    <Page title={t('menu.title')} description={t('menu.subtitle')}>
      {session.error ? <ErrorState title={t(`errors.${getQnaErrorKey(session.error)}`)} onRetry={session.refetch} /> : (
        <>
          <Segmented
            label={t('menu.title')}
            value={tab}
            onChange={setTab}
            options={[{ value: 'topics', label: t('menu.tabCategories') }, { value: 'history', label: t('menu.tabHistory') }]}
            className="mb-5"
          />
          {tab === 'history' ? <QnaHistory />
            : active ? (
              <Card surface={partnerWaits ? 'pink' : 'plain'} className="p-6 sm:p-10">
                <EmptyState
                  stacked
                  image={duo}
                  title={partnerWaits ? t('menu.waitingTitle', { name: partner.name }) : t('menu.continueTitle')}
                  description={t(partnerWaits ? 'menu.waitingBody' : 'menu.continueBody')}
                  action={<ButtonLink href="/qna/session" size="lg">{t('menu.continueCta')}</ButtonLink>}
                />
              </Card>
            ) : <CategoryGrid />}
        </>
      )}
    </Page>
  )
}
