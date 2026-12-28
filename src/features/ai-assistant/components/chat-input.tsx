'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChatField } from '@/components/ui/chat-field'

interface ChatInputProps {
  onSend: (message: string) => void
  isSending: boolean
  initialText?: string
  disabled?: boolean
  disabledMessage?: string
}

export function ChatInput({ onSend, isSending, initialText = '', disabled, disabledMessage }: ChatInputProps) {
  const t = useTranslations('aiAssistant')
  const [text, setText] = useState(initialText)
  if (disabled) {
    return (
      <div role="status" className="rounded-[26px] bg-surface-cream px-5 py-4 text-center">
        <p className="text-[16px] font-semibold">{t('limitReached')}</p>
        {disabledMessage && <p className="mt-0.5 text-[14px] text-[#d9cfc0]">{disabledMessage}</p>}
      </div>
    )
  }
  return (
    <ChatField
      label={t('placeholder')}
      placeholder={t('placeholder')}
      sendLabel={t('send')}
      value={text}
      onChange={setText}
      onSend={(message) => {
        setText('')
        onSend(message)
      }}
      isBusy={isSending}
      autoFocus={!!initialText}
    />
  )
}
