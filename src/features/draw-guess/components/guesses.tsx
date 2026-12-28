'use client'

import { useEffect, useState } from 'react'
import Image, { type StaticImageData } from 'next/image'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { ArrowUp } from 'lucide-react'
import blueWatching from '@/assets/fluffy/blue-curious.webp'
import blueWrong from '@/assets/fluffy/moods/blue-sad.webp'
import pinkWrong from '@/assets/fluffy/moods/pink-sad.webp'
import pinkWatching from '@/assets/fluffy/pink-hello.webp'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/field'
import { useSpace, type Person } from '@/features/relationship/space'
import { drawKeys, useRoundGuesses, useSubmitDrawGuess } from '../queries'
import type { DrawGuess } from '../types'

const faces: Record<Person['tone'], { watching: StaticImageData; wrong: StaticImageData }> = {
  blue: { watching: blueWatching, wrong: blueWrong },
  pink: { watching: pinkWatching, wrong: pinkWrong },
}

/** The guesser's character with the guesses so far. It pulls a face at every wrong one. */
export function Guesses({ roundId, canGuess }: { roundId: string; canGuess: boolean }) {
  const t = useTranslations('drawGuess.guesses')
  const { you, partner } = useSpace()
  const { data: guesses } = useRoundGuesses(roundId)
  const guesser = canGuess ? you : partner
  const isWrong = useJustChanged(guesses?.length)
  return (
    <Card surface={guesser.tone} className="p-5">
      <div className="flex items-center gap-4">
        <div key={guesses?.length} className={isWrong ? 'motion-safe:animate-shake' : ''}>
          <Image src={faces[guesser.tone][isWrong ? 'wrong' : 'watching']} alt="" sizes="96px" priority draggable={false} className="h-auto w-20 select-none lg:w-24" />
        </div>
        <p role="status" className="min-w-0 text-[16px] leading-[1.45]">
          {isWrong ? t(canGuess ? 'wrong' : 'theirsWrong') : canGuess ? t('yours', { name: partner.name }) : t('theirs', { name: partner.name })}
        </p>
      </div>
      {canGuess && <GuessForm roundId={roundId} />}
      {!!guesses?.length && <GuessList guesses={guesses} />}
    </Card>
  )
}

const FACE_MS = 2200

/** True for a moment after the number of guesses goes up. */
function useJustChanged(count: number | undefined) {
  const [seen, setSeen] = useState(count)
  useEffect(() => {
    if (count === seen) return
    // The guesses that were already there on arrival are not news.
    const timer = setTimeout(() => setSeen(count), seen === undefined ? 0 : FACE_MS)
    return () => clearTimeout(timer)
  }, [count, seen])
  return count !== undefined && seen !== undefined && count > seen
}

function GuessForm({ roundId }: { roundId: string }) {
  const t = useTranslations('drawGuess')
  const queryClient = useQueryClient()
  const submit = useSubmitDrawGuess()
  const [text, setText] = useState('')
  const guess = text.trim()
  const isClosed = submit.data === 'timeout' || submit.data === 'closed'
  return (
    <form
      className="mt-4 flex items-start gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!guess || submit.isPending) return
        submit.mutate({ roundId, guess }, {
          onSuccess: () => {
            setText('')
            void queryClient.invalidateQueries({ queryKey: drawKeys.guesses(roundId) })
          },
        })
      }}
    >
      <div className="flex-1">
        <TextField
          id="guess"
          aria-label={t('guesses.label')}
          placeholder={t('guesses.placeholder')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="send"
          error={submit.error ? t('errors.guess') : isClosed ? t('guesses.closed') : undefined}
        />
      </div>
      <Button type="submit" size="iconLg" disabled={!guess || submit.isPending} aria-label={t('guesses.send')}><ArrowUp size={20} aria-hidden /></Button>
    </form>
  )
}

function GuessList({ guesses }: { guesses: DrawGuess[] }) {
  const t = useTranslations('drawGuess.guesses')
  return (
    <ul aria-label={t('list')} className="mt-4 flex flex-wrap gap-2">
      {[...guesses].reverse().map((guess) => (
        <li key={guess.id} className={`max-w-full break-words rounded-full px-4 py-1.5 text-[15px] ${guess.is_correct ? 'bg-white font-semibold text-ink' : 'bg-white/10 text-white/75 line-through decoration-white/40'}`}>{guess.guess_text}</li>
      ))}
    </ul>
  )
}
