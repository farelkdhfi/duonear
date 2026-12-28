'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowUp, ChevronDown } from 'lucide-react'
import { Button, buttonClass } from '@/components/ui/button'
import { inputLook } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { getDebateErrorKey } from '../errors'
import { useSendDebateMessage } from '../queries'
import type { AiProvider, Debate, DebateMessage } from '../types'
import { MediatorImage } from './mediator-image'

const UNLIMITED = 999_999
const providers = { auto: null, openrouter: 'OpenRouter', groq: 'Groq' }

/** Where you write, and where you call in the AI. */
export function Composer({ debate, messages, isThinking, error, onAsk }: {
  debate: Debate
  messages: DebateMessage[]
  isThinking: boolean
  error?: string
  onAsk: (provider?: AiProvider) => void
}) {
  const t = useTranslations('debates')
  const [text, setText] = useState('')
  const [provider, setProvider] = useState<keyof typeof providers>('auto')
  const send = useSendDebateMessage(debate.id)

  const written = messages.filter((message) => message.role === 'user')
  // The AI only gets something to do when there is a message it hasn't seen.
  const lastNote = messages.filter((message) => message.role === 'ai' && !message.is_final_verdict).at(-1)
  const lastWritten = written.at(-1)
  const hasNews = !!lastWritten && (!lastNote || new Date(lastWritten.created_at) > new Date(lastNote.created_at))

  const content = text.trim()
  const canSend = !!content && !isThinking && !send.isPending
  const submit = () => canSend && send.mutate({ debateId: debate.id, content }, { onSuccess: () => setText('') })
  const problem = send.error ? t(`errors.${getDebateErrorKey(send.error)}`, { max: 0 }) : error
  const isActive = debate.status === 'active'
  if (!isActive && !problem) {
    return debate.status === 'pending_verdict' ? null : <p className="shrink-0 border-t border-white/[0.07] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 text-center text-[15px] text-soft">{t('composer.ended')}</p>
  }
  return (
    <div className="shrink-0 border-t border-white/[0.07] pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto w-full max-w-[860px] space-y-3 px-4 sm:px-6">
        {problem && <Notice tone="error">{problem}</Notice>}
        {isActive && (
          <>
            <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); submit() }}>
              <textarea
                aria-label={t('composer.label')}
                rows={1}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                  event.preventDefault()
                  submit()
                }}
                placeholder={t('composer.placeholder')}
                className={`field-sizing-content max-h-40 min-h-13 resize-none rounded-[26px] px-5 py-3.5 leading-[1.5] ${inputLook}`}
              />
              <Button type="submit" size="iconLg" disabled={!canSend} aria-label={t('composer.send')}><ArrowUp size={20} aria-hidden /></Button>
            </form>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!hasNews || isThinking}
                onClick={() => onAsk(provider === 'auto' ? undefined : provider)}
                className={buttonClass({ variant: 'quiet', size: 'sm', className: '!bg-surface-cream !pl-2 text-cream enabled:hover:brightness-125' })}
              >
                <MediatorImage look="happy" className="w-7" />
                {t('composer.ask')}
              </button>
              <label className="relative flex h-10 items-center rounded-full text-[14px] text-soft transition hover:text-white has-focus-visible:outline-2 has-focus-visible:outline-blush">
                <span className="sr-only">{t('composer.provider')}</span>
                <select value={provider} onChange={(event) => setProvider(event.target.value as keyof typeof providers)} className="h-full cursor-pointer appearance-none bg-transparent pl-3 pr-8 outline-none">
                  {Object.entries(providers).map(([value, name]) => <option key={value} value={value} className="bg-surface">{name ?? t('composer.providerAuto')}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-2.5" />
              </label>
              <p className="ml-auto text-right text-[14px] text-faint">
                {!isThinking && !hasNews && <span className="max-sm:hidden">{t(written.length ? 'composer.sendAgain' : 'composer.sendFirst')} </span>}
                {debate.max_messages < UNLIMITED && <span className="tabular-nums">{t('composer.count', { count: written.length, max: debate.max_messages })}</span>}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
