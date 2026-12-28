'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { RefreshCw } from 'lucide-react'
import pinkHello from '@/assets/fluffy/pink-hello.webp'
import pinkPout from '@/assets/fluffy/pink-pout.webp'
import { Button } from '@/components/ui/button'
import { TextArea } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getQnaErrorKey } from '../errors'
import { useRerollQuestion, useSubmitAnswer } from '../queries'
import type { ActiveQnaSession } from '../types'
import { AnswerCard, AnswerText } from './answer-card'
import { QuestionCard } from './question-card'

/** A question that still waits for one or two answers. */
export function OpenQuestion({ session }: { session: ActiveQnaSession }) {
  const t = useTranslations('qna')
  const { you, partner } = useSpace()
  const reroll = useRerollQuestion()
  const partnerAnswered = session.partner_has_answered
  const canReroll = session.my_answer === null && !partnerAnswered
  const rerollError = reroll.error && getQnaErrorKey(reroll.error)
  return (
    <>
      <QuestionCard
        session={session}
        action={canReroll && (
          <Button variant="quiet" size="sm" onClick={() => reroll.mutate(session.session_id)} disabled={reroll.isPending} aria-busy={reroll.isPending}>
            <RefreshCw size={16} aria-hidden className={reroll.isPending ? 'motion-safe:animate-spin' : ''} />
            {t('card.change')}
          </Button>
        )}
      />
      {rerollError && <div className="mb-4"><Notice tone="error">{t(rerollError === 'exhausted' ? 'card.rerollExhausted' : `errors.${rerollError}`)}</Notice></div>}
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
        <AnswerCard person={you}>
          {session.my_answer === null
            // A different question starts with an empty field.
            ? <AnswerForm key={session.question_id} sessionId={session.session_id} disabled={reroll.isPending} />
            : <AnswerText>{session.my_answer}</AnswerText>}
        </AnswerCard>
        <AnswerCard person={partner}>
          <div className="my-auto flex items-center gap-5">
            <Image src={partnerAnswered ? pinkHello : pinkPout} alt="" sizes="120px" draggable={false} className="h-auto w-24 shrink-0 select-none motion-safe:animate-[bob_3.6s_ease-in-out_infinite]" />
            <p role="status" className="text-[16px] leading-[1.5] text-[#e3cdd8]">
              {t(partnerAnswered ? 'answer.partnerAnswered' : session.my_answer === null ? 'answer.partnerThinking' : 'answer.waitingPartner', { name: partner.name })}
            </p>
          </div>
        </AnswerCard>
      </div>
    </>
  )
}

function AnswerForm({ sessionId, disabled }: { sessionId: string; disabled: boolean }) {
  const t = useTranslations('qna')
  const [answer, setAnswer] = useState('')
  const submit = useSubmitAnswer()
  const answerText = answer.trim()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (answerText && !disabled) submit.mutate({ sessionId, answerText })
      }}
    >
      <TextArea
        id="qna-answer"
        aria-label={t('answer.mine')}
        placeholder={t('answer.placeholder')}
        hint={t('answer.privacy')}
        rows={5}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        error={submit.error ? t(`errors.${getQnaErrorKey(submit.error)}`) : undefined}
      />
      <Button type="submit" disabled={!answerText || disabled || submit.isPending} aria-busy={submit.isPending} className="mt-4 max-sm:w-full">{t('answer.submit')}</Button>
    </form>
  )
}
