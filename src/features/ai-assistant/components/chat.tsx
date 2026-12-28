'use client'

import { useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { History, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { Skeleton } from '@/components/ui/skeleton'
import { MediatorImage } from '@/components/fluffy/mediator-image'
import { useSpace } from '@/features/relationship/space'
import { useConversationMessages, useMessagesSentToday, useSendMessage, useStartNewConversation } from '../queries'
import { ChatInput } from './chat-input'
import { ConversationsDialog } from './conversations-dialog'
import { Message, UserMessage } from './message'

const examples = ['mood', 'goals', 'planner', 'qna'] as const

export function Chat({ conversationId, dailyLimit, onOpen }: {
  /** Undefined for a chat that has not started yet. */
  conversationId: string | undefined
  dailyLimit: number
  onOpen: (conversationId?: string) => void
}) {
  const t = useTranslations('aiAssistant')
  const locale = useLocale() === 'en' ? 'en' : 'id'
  const { relationship } = useSpace()
  const { data: messages = [], isLoading, error, refetch } = useConversationMessages(conversationId)
  const { data: sentToday } = useMessagesSentToday()
  const start = useStartNewConversation(relationship.id)
  const send = useSendMessage()
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [example, setExample] = useState('')
  const [firstText, setFirstText] = useState<string | null>(null)

  const used = sentToday ?? 0
  const isHere = send.variables?.conversationId === conversationId
  const isWaiting = start.isPending || (send.isPending && isHere)
  const pendingText = !isWaiting ? null : start.isPending ? firstText : send.variables?.message
  // The server may have stored the question already, while the answer is still on its way.
  const lastMessage = messages.at(-1)
  const isStored = lastMessage?.role === 'user' && lastMessage.content === pendingText
  const hasFailed = start.isError || (send.isError && isHere)
  const isEmpty = !isLoading && !error && messages.length === 0 && !isWaiting

  function sendTo(id: string, message: string) {
    send.mutate({ conversationId: id, message, locale }, { onError: () => refetch() })
  }

  function handleSend(message: string) {
    if (isWaiting) return
    setExample('')
    if (conversationId) return sendTo(conversationId, message)
    setFirstText(message)
    start.mutate(undefined, {
      onSuccess: ({ id }) => {
        onOpen(id)
        sendTo(id, message)
      },
    })
  }

  function open(id?: string) {
    start.reset()
    setExample('')
    setIsHistoryOpen(false)
    onOpen(id)
  }

  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages.length, pendingText, hasFailed])

  return (
    // The menu at the bottom of small screens takes the 7rem.
    <div className="flex h-[calc(100dvh-7rem)] flex-col md:h-dvh">
      <header className="mx-auto flex w-full max-w-[820px] shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-6 md:pt-6">
        <Button variant="quiet" size="sm" onClick={() => setIsHistoryOpen(true)}><History size={16} aria-hidden />{t('history')}</Button>
        {conversationId && <Button variant="quiet" size="sm" onClick={() => open()}><Plus size={16} aria-hidden />{t('newChat')}</Button>}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex min-h-full w-full max-w-[820px] flex-col px-4 py-5 sm:px-6">
          {isEmpty && <Welcome onPick={setExample} />}
          {isLoading && <div className="space-y-6"><Skeleton className="ml-auto h-13 w-1/2 rounded-[24px]" /><Skeleton className="h-32 rounded-[32px]" /></div>}
          {error && <Notice tone="error">{t('loadError')}</Notice>}
          <div className="space-y-7">
            {messages.map((message) => <Message key={message.id} message={message} />)}
            {pendingText && !isStored && <UserMessage>{pendingText}</UserMessage>}
            {isWaiting && (
              <div role="status" className="flex items-center gap-3 text-cream">
                <MediatorImage look="thinking" className="w-12 motion-safe:animate-[bob_2.4s_ease-in-out_infinite]" />
                {t('typing')}
              </div>
            )}
            {hasFailed && <Notice tone="error">{t('sendError')}</Notice>}
          </div>
          <div ref={end} className="h-px shrink-0" />
        </div>
      </div>

      <footer className="mx-auto w-full max-w-[820px] shrink-0 px-4 pb-3 pt-2 sm:px-6 md:pb-5">
        {/* A new key puts the picked example in the field. */}
        <ChatInput key={example} initialText={example} onSend={handleSend} isSending={isWaiting} disabled={used >= dailyLimit} disabledMessage={t('limitTomorrow', { limit: dailyLimit })} />
        <p className="mt-2.5 text-center text-[13px] text-faint">{t('dailyCount', { used, limit: dailyLimit })} {t('disclaimer')}</p>
      </footer>
      <ConversationsDialog open={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} activeId={conversationId} onOpen={open} />
    </div>
  )
}

function Welcome({ onPick }: { onPick: (question: string) => void }) {
  const t = useTranslations('aiAssistant')
  return (
    <div className="my-auto text-center">
      <MediatorImage look="happy" className="mx-auto w-32 motion-safe:animate-deal sm:w-36" />
      <h2 className="mt-5 text-balance text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-[-0.04em]">{t('welcome')}</h2>
      <p className="mx-auto mt-3 max-w-[46ch] text-[16px] leading-[1.5] text-soft">{t('welcomeDescription')}</p>
      <div className="mx-auto mt-7 grid max-w-[620px] gap-2 sm:grid-cols-2">
        {examples.map((key) => {
          const question = t(`examples.${key}`)
          return (
            <button key={key} type="button" onClick={() => onPick(question)} className="rounded-[24px] bg-surface-cream px-5 py-4 text-left text-[15px] leading-[1.4] text-[#efe3cf] transition duration-200 hover:brightness-125 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-blush">
              {question}
            </button>
          )
        })}
      </div>
    </div>
  )
}
