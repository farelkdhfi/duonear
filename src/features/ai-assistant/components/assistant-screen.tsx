'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PageLoader } from '@/components/layout/page-loader'
import { useMySubscription } from '@/features/subscription/queries'
import { getActivePlanType } from '@/features/subscription/utils'
import { DAILY_MESSAGES } from '../access'
import { AssistantIntro } from './assistant-intro'
import { Chat } from './chat'

const HOME = '/ai-assistant'

/** One screen for a new chat and for every saved one, so changing between them never reloads the page. */
export function AssistantScreen() {
  const t = useTranslations('aiAssistant')
  const conversationId = usePathname().split('/')[2]
  const { data: subscription, isLoading } = useMySubscription()
  if (isLoading) return <PageLoader />
  const dailyLimit = DAILY_MESSAGES[getActivePlanType(subscription ?? null)]
  if (dailyLimit === 0) return <AssistantIntro />
  return (
    <>
      <h1 className="sr-only">{t('title')}</h1>
      <Chat
        conversationId={conversationId}
        dailyLimit={dailyLimit}
        onOpen={(id) => window.history.pushState(null, '', id ? `${HOME}/${id}` : HOME)}
      />
    </>
  )
}
