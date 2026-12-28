'use client'

import { memo, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Copy } from 'lucide-react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import { MediatorImage } from '@/components/fluffy/mediator-image'
import type { AiAssistantMessage } from '../types'

const COPIED_MS = 1800
const plugins = [remarkGfm, remarkBreaks]
const components: Components = {
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
  table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
}

/** How the parts of an answer look. The first and last part have no space around them. */
const prose = [
  'min-w-0 break-words text-[16px] leading-[1.65] [&>*]:my-3.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
  '[&_:is(h1,h2,h3,h4)]:text-[18px] [&_:is(h1,h2,h3,h4)]:font-semibold [&_:is(h1,h2,h3,h4)]:leading-snug [&_strong]:font-semibold',
  '[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:space-y-1.5 [&_:is(ul,ol)]:pl-5 [&_li]:marker:text-faint',
  '[&_a]:underline [&_a]:decoration-white/40 [&_a]:underline-offset-4 [&_blockquote]:rounded-[20px] [&_blockquote]:bg-white/[0.06] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_hr]:border-white/10',
  '[&_code]:rounded-md [&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[14px] [&_pre]:overflow-x-auto [&_pre]:rounded-[20px] [&_pre]:bg-white/[0.06] [&_pre]:p-4 [&_pre_code]:bg-transparent [&_pre_code]:p-0',
  '[&_:is(th,td)]:border-b [&_:is(th,td)]:border-white/10 [&_:is(th,td)]:py-2 [&_:is(th,td)]:pr-5 [&_:is(th,td)]:text-left [&_th]:font-semibold',
].join(' ')

export function UserMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[24px] rounded-br-lg bg-[#1f3a57] px-5 py-3 text-[16px] leading-[1.5]">{children}</p>
    </div>
  )
}

export const Message = memo(function Message({ message }: { message: AiAssistantMessage }) {
  return message.role === 'user' ? <UserMessage>{message.content}</UserMessage> : <Answer message={message} />
})

function Answer({ message }: { message: AiAssistantMessage }) {
  const t = useTranslations('aiAssistant')
  const [isCopied, setIsCopied] = useState(false)
  const sources = (message.tools_used ?? []).map((tool) => (t.has(`sources.${tool as 'get_mood_summary'}`) ? t(`sources.${tool as 'get_mood_summary'}`) : tool))

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), COPIED_MS)
    } catch {
      // The browser may not allow it. The text can still be selected.
    }
  }

  return (
    <div className="flex items-start gap-3">
      <MediatorImage look="happy" className="w-10 sm:w-12" />
      <div className="min-w-0 flex-1 pt-1.5">
        <div className={prose}><ReactMarkdown remarkPlugins={plugins} components={components}>{message.content}</ReactMarkdown></div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-faint">
          <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-full transition hover:text-white focus-visible:outline-2 focus-visible:outline-blush">
            {isCopied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
            {t(isCopied ? 'copied' : 'copy')}
          </button>
          {sources.length > 0 && <span>{t('sourcesLabel', { list: sources.join(', ') })}</span>}
        </div>
      </div>
    </div>
  )
}
