'use client'

import { useMemo, useState, type ChangeEvent, type CSSProperties } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { COATS } from '@/components/fluffy/coats'
import { MoodImage } from '@/components/fluffy/mood-image'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RangeField, TextArea } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { StepProgress } from '@/components/ui/step-progress'
import { useSpace } from '@/features/relationship/space'
import { useMySubscription } from '@/features/subscription/queries'
import { getCheckinErrorKey } from '../errors'
import { MOOD_COATS } from '../mood-faces'
import { useCheckinEditCountToday, useUpsertCheckin } from '../queries'
import { createDailyCheckinSchema, SCORE_MAX, SCORE_MIN, type DailyCheckinFormValues } from '../schemas'
import type { DailyCheckin, Mood } from '../types'

const MOODS: Mood[] = ['happy', 'neutral', 'sad', 'tired', 'stressed']
const FREE_EDITS_PER_DAY = 3
const steps = ['mood', 'body', 'thoughts'] as const
const thoughts = [
  ['likedToday', 'liked'],
  ['dislikedToday', 'disliked'],
  ['needsFromPartner', 'needs'],
  ['note', 'note'],
] as const

const toFormValues = (checkin: DailyCheckin | null): DailyCheckinFormValues => ({
  mood: checkin?.mood ?? 'neutral',
  energy: checkin?.energy ?? 5,
  stress: checkin?.stress ?? 5,
  likedToday: checkin?.liked_today ?? '',
  dislikedToday: checkin?.disliked_today ?? '',
  needsFromPartner: checkin?.needs_from_partner ?? '',
  note: checkin?.note ?? '',
})

/** Mood, energy, and a few thoughts, one short step at a time. It can be saved from any step. */
export function CheckinForm({ date, existing, onMoodChange }: {
  date: string
  existing: DailyCheckin | null
  onMoodChange: (mood: Mood) => void
}) {
  const t = useTranslations('checkins.form')
  const tm = useTranslations('checkins.moods')
  const tv = useTranslations('checkins.validation')
  const te = useTranslations('checkins.errors')
  const { relationship, partner } = useSpace()
  const [step, setStep] = useState(0)
  const [isSaved, setIsSaved] = useState(false)

  const save = useUpsertCheckin()
  const { data: subscription } = useMySubscription()
  const used = useCheckinEditCountToday(relationship.id, date).data ?? 0
  const max = subscription ? subscription.max_mood_edits_per_day : FREE_EDITS_PER_DAY
  const isLimitReached = max !== null && used >= max

  const schema = useMemo(() => createDailyCheckinSchema(tv), [tv])
  const values = useMemo(() => toFormValues(existing), [existing])
  const { register, handleSubmit, watch, formState: { errors } } = useForm<DailyCheckinFormValues>({
    resolver: zodResolver(schema),
    defaultValues: values,
    values, // Follows a check-in that was changed on another device.
  })
  const mood = watch('mood')
  // The form keeps one handler for all five moods, so it reads which one it was.
  const pickMood = (event: ChangeEvent<HTMLInputElement>) => onMoodChange(event.target.value as Mood)

  const submit = handleSubmit(
    (form) => {
      if (isLimitReached) return
      save.mutate({ relationshipId: relationship.id, date, values: form }, { onSuccess: () => setIsSaved(true) })
    },
    (invalid: FieldErrors<DailyCheckinFormValues>) => setStep(invalid.mood ? 0 : invalid.energy || invalid.stress ? 1 : 2),
  )

  if (isSaved) {
    return (
      <Card className="flex flex-col items-center p-7 text-center sm:p-9">
        <MoodImage tone="mood" mood={mood} isMoving className="w-28" />
        <h2 role="status" className="mt-4 text-[24px] font-semibold tracking-[-0.03em]">{t('savedTitle')}</h2>
        <p className="mt-2 text-balance text-[15px] leading-[1.5] text-soft">{t('savedBody', { name: partner.name })}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="quiet" onClick={() => { setIsSaved(false); setStep(0) }}>{t('change')}</Button>
          <ButtonLink href="/dashboard">{t('backToDashboard')}</ButtonLink>
        </div>
      </Card>
    )
  }

  const isLast = step === steps.length - 1
  return (
    <Card className="p-5 sm:p-7">
      <form onSubmit={submit} noValidate>
        <StepProgress step={step + 1} total={steps.length} />
        <h2 className="mt-6 text-[22px] font-semibold tracking-[-0.02em]">{t(`steps.${steps[step]}`)}</h2>

        <fieldset disabled={isLimitReached} className="mt-5 min-w-0 disabled:opacity-60">
          {step === 0 && (
            <div className="grid grid-cols-5 gap-1.5">
              {MOODS.map((value) => (
                <label key={value} style={{ '--mood': COATS[MOOD_COATS[value]].base } as CSSProperties} className="relative flex cursor-pointer flex-col items-center gap-2 rounded-[22px] px-0.5 pb-3 pt-2.5 text-center text-[13px] font-medium leading-tight text-soft transition duration-200 hover:bg-white/[0.06] outline-2 -outline-offset-2 outline-transparent has-checked:bg-(--mood)/20 has-checked:text-white has-checked:outline-(--mood) has-focus-visible:bg-white/10 sm:text-[14px]">
                  <input type="radio" value={value} className="sr-only" {...register('mood', { onChange: pickMood })} />
                  <MoodImage tone="mood" mood={value} isMoving={value === mood} className="w-full max-w-16" />
                  {tm(value)}
                </label>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-8">
              {(['energy', 'stress'] as const).map((score) => (
                <RangeField
                  key={score}
                  {...register(score, { valueAsNumber: true })}
                  id={score}
                  label={t(`wellbeing.${score}`)}
                  value={watch(score)}
                  min={SCORE_MIN}
                  max={SCORE_MAX}
                  minLabel={t(`wellbeing.${score}Min`)}
                  maxLabel={t(`wellbeing.${score}Max`)}
                  tone={score === 'energy' ? 'blue' : 'pink'}
                  error={errors[score]?.message}
                />
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-5">
              {thoughts.map(([field, copy]) => (
                <TextArea
                  key={field}
                  id={field}
                  rows={2}
                  label={t(`reflection.${copy}`)}
                  placeholder={t(`reflection.${copy}Placeholder`)}
                  error={errors[field]?.message}
                  {...register(field)}
                />
              ))}
            </div>
          )}
        </fieldset>

        <div className="mt-7 space-y-4">
          {save.error && <Notice tone="error">{te(getCheckinErrorKey(save.error))}</Notice>}
          {isLimitReached && <Notice tone="info">{t('limitReached')}</Notice>}
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="quiet" size="iconLg" onClick={() => setStep(step - 1)} aria-label={t('previous')}>
                <ArrowLeft size={18} aria-hidden />
              </Button>
            )}
            <Button key="save" type="submit" variant={isLast ? 'primary' : 'quiet'} size="lg" className="flex-1 !px-4" disabled={save.isPending || isLimitReached}>
              {save.isPending && <Loader2 size={17} aria-hidden className="animate-spin" />}
              {t(save.isPending ? 'saving' : 'save')}
            </Button>
            {!isLast && (
              <Button key="next" size="lg" className="flex-1 !px-4" onClick={() => setStep(step + 1)}>{t('next')}</Button>
            )}
          </div>
          <p className="text-center text-[14px] text-faint">{max === null ? t('unlimited') : t('editCount', { used, max })}</p>
        </div>
      </form>
    </Card>
  )
}
