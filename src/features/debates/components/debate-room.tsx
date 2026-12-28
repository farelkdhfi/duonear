'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft } from 'lucide-react'
import { AiMark } from '@/components/ai-wave/ai-mark'
import { AiWave } from '@/components/ai-wave/ai-wave'
import { BackLink, PageFrame } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Avatar } from '@/components/ui/avatar'
import { Button, ButtonLink } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { ErrorState } from '@/components/ui/error-state'
import { useSpace } from '@/features/relationship/space'
import { useDays } from '@/lib/use-days'
import { getDebateErrorKey } from '../errors'
import { useAutoFinalVerdict, useDebate, useDebateMessages, useRequestAiAnalysis, useResolveDebate } from '../queries'
import type { Debate, DebateMessage } from '../types'
import { useIsProcessing } from '../use-is-processing'
import { ChatBubble } from './chat-bubble'
import { Composer } from './composer'
import { MediatorNote, MediatorThinking } from './mediator-note'
import { StatusTag } from './status-tag'
import { Verdict } from './verdict'

export function DebateRoom({ debateId }: { debateId: string }) {
  const t = useTranslations('debates')
  const debate = useDebate(debateId)
  const messages = useDebateMessages(debateId)
  if (debate.isLoading || messages.isLoading) return <PageLoader fullScreen />
  const error = debate.error ?? messages.error
  if (!debate.data || !messages.data) {
    return (
      <PageFrame>
        <BackLink href="/debates" label={t('page.title')} />
        <ErrorState title={t(`errors.${error ? getDebateErrorKey(error) : 'notFound'}`, { max: 0 })} onRetry={() => Promise.all([debate.refetch(), messages.refetch()])} />
      </PageFrame>
    )
  }
  return <Room debate={debate.data} messages={messages.data} />
}

function Room({ debate, messages }: { debate: Debate; messages: DebateMessage[] }) {
  const t = useTranslations('debates')
  const locale = useLocale() === 'en' ? 'en' : 'id'
  const { relationship, you, personOf } = useSpace()
  const { dayOf, dayTitle } = useDays()
  const ask = useRequestAiAnalysis(debate.id, locale)
  const verdict = useAutoFinalVerdict(debate.id, locale)
  const resolve = useResolveDebate(relationship.id)
  const isProcessing = useIsProcessing(debate)
  const [isEnding, setIsEnding] = useState(false)

  const isActive = debate.status === 'active'
  const isAwaitingVerdict = debate.status === 'pending_verdict'
  const isThinking = isProcessing || ask.isPending || isAwaitingVerdict
  const hasOwnWords = messages.some((message) => message.role === 'user')
  const aiError = isAwaitingVerdict ? verdict.error : ask.error
  const requester = debate.ai_processing_requested_by && personOf(debate.ai_processing_requested_by)

  const lastItem = useRef<HTMLDivElement>(null)
  const hasScrolled = useRef(false)
  const lastMessage = messages.at(-1)
  const lastIsLong = !isThinking && lastMessage?.role === 'ai'
  useEffect(() => {
    // Long answers start at their first line. Everything else ends in view.
    lastItem.current?.scrollIntoView({ block: lastIsLong ? 'start' : 'end', behavior: hasScrolled.current ? 'smooth' : 'instant' })
    hasScrolled.current = true
  }, [lastMessage?.id, isThinking, lastIsLong])

  return (
    <div className="fixed inset-0 flex h-dvh flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.07] px-3 py-3 sm:px-5">
        <ButtonLink href="/debates" variant="quiet" size="icon" aria-label={t('room.backToList')}><ArrowLeft size={18} aria-hidden /></ButtonLink>
        <AiMark look={debate.ai_persona} className="w-10" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold leading-tight">{debate.title}</p>
          <p className="truncate text-[14px] text-soft">{t('room.mediator', { persona: t(`personas.${debate.ai_persona}.label`) })}</p>
        </div>
        {!isActive ? <StatusTag status={debate.status} />
          : hasOwnWords && <Button variant="quiet" size="sm" disabled={isThinking} onClick={() => setIsEnding(true)}>{t('room.end')}</Button>}
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex min-h-full w-full max-w-[860px] flex-col justify-end px-4 py-6 sm:px-6">
          <Opening debate={debate} isEmpty={messages.length === 0} />
          {messages.map((message, index) => {
            const previous = messages[index - 1]
            const day = dayOf(message.created_at)
            const isNewDay = !previous || dayOf(previous.created_at) !== day
            const isLast = message === lastMessage && !isThinking
            return (
              <Fragment key={message.id}>
                {isNewDay && <p className="mb-2 mt-8 text-center text-[14px] text-faint first-letter:uppercase">{dayTitle(day)}</p>}
                <div ref={isLast ? lastItem : undefined} className="scroll-m-5">
                  {message.role === 'user'
                    ? <ChatBubble message={message} person={personOf(message.sender_id)} isMine={message.sender_id === you.id} continues={!isNewDay && previous.role === 'user' && previous.sender_id === message.sender_id} />
                    : message.is_final_verdict ? <Verdict message={message} persona={debate.ai_persona} />
                    : <MediatorNote message={message} persona={debate.ai_persona} />}
                </div>
              </Fragment>
            )
          })}
          {isThinking && (
            <div ref={lastItem} className="scroll-m-5">
              <MediatorThinking
                persona={debate.ai_persona}
                text={isAwaitingVerdict ? t('thinking.verdict') : requester && requester.id !== you.id ? t('thinking.invited', { name: requester.name }) : t('thinking.comment')}
                // Asking for the verdict happens by itself. This is for when that got lost.
                onRetry={isAwaitingVerdict && !isProcessing && !verdict.isPending ? () => verdict.mutate({ debateId: debate.id, mode: 'final_verdict' }) : undefined}
              />
            </div>
          )}
        </div>
      </main>

      <Composer
        debate={debate}
        messages={messages}
        isThinking={isThinking}
        error={aiError ? t(`errors.${getDebateErrorKey(aiError)}`, { max: 0 }) : undefined}
        onAsk={(provider) => ask.mutate({ debateId: debate.id, mode: 'comment', provider })}
      />
      <ConfirmDialog
        open={isEnding}
        onClose={() => setIsEnding(false)}
        onConfirm={() => resolve.mutate(debate.id, { onSuccess: () => setIsEnding(false) })}
        title={t('room.confirmTitle')}
        description={t('room.confirmBody')}
        confirmLabel={t('room.confirmYes')}
        isPending={resolve.isPending}
        error={resolve.error ? t(`errors.${getDebateErrorKey(resolve.error)}`, { max: 0 }) : undefined}
      />
    </div>
  )
}

/** Both of you with the mediator in the middle, above the first message. */
function Opening({ debate, isEmpty }: { debate: Debate; isEmpty: boolean }) {
  const t = useTranslations('debates.room')
  const { you, partner } = useSpace()
  return (
    <div className={`flex flex-col items-center px-2 text-center ${isEmpty ? 'my-auto' : 'pb-4 pt-6'}`}>
      <div className="flex items-end">
        <Avatar name={partner.name} url={partner.avatarUrl} tone={partner.tone} className="-mr-3 size-14 text-[20px] motion-safe:animate-pop" />
        <AiWave look={debate.ai_persona} energy={0.55} className="relative z-10 w-36 motion-safe:animate-deal sm:w-40" />
        <Avatar name={you.name} url={you.avatarUrl} tone={you.tone} className="-ml-3 size-14 text-[20px] motion-safe:animate-pop" />
      </div>
      <h1 className="mt-5 max-w-[22ch] text-balance break-words text-[clamp(26px,4vw,38px)] font-semibold leading-[1.15] tracking-[-0.035em]">{debate.title}</h1>
      {isEmpty && <p className="mt-3 max-w-[44ch] text-[16px] leading-[1.5] text-soft">{t('empty')}</p>}
    </div>
  )
}
