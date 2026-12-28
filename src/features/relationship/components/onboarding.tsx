'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import type { FaceName } from '@/components/fluffy/faces'
import { FluffyPair, FluffyProvider, useFluffySlot } from '@/components/fluffy/fluffy-stage'
import { useFeelings } from '@/components/fluffy/use-feelings'
import { LanguageSwitcher } from '@/components/language-switcher'
import { Brand } from '@/components/layout/brand'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { StepProgress } from '@/components/ui/step-progress'
import { createRelationship, joinRelationship } from '../api'
import { getRelationshipErrorKey } from '../errors'
import { relationshipKeys } from '../queries'
import {
  createJoinRelationshipSchema,
  createRelationshipSchema,
  getMaxStartedAt,
  getMinStartedAt,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  type CreateRelationshipFormValues,
  type JoinRelationshipFormValues,
} from '../schemas'

const choices = ['create', 'join'] as const
type Choice = (typeof choices)[number]
type Step = 'choose' | 'name' | 'date' | 'join'

const flows: Record<Choice, Step[]> = {
  create: ['choose', 'name', 'date'],
  join: ['choose', 'join'],
}

const faces: Record<Step, FaceName[]> = {
  choose: ['hello', 'curious', 'soft'],
  name: ['curious', 'chat', 'happy'],
  date: ['happy', 'giggle', 'shy'],
  join: ['happy', 'giggle', 'hello'],
}

const FAR = 0.75

/** One question at a time. With every answer the two sit a little closer. */
export function Onboarding() {
  const t = useTranslations('landing')
  return (
    <FluffyProvider>
      <main className="flex min-h-svh flex-col overflow-x-clip">
        <header className="mx-auto flex h-[76px] w-full max-w-[1240px] shrink-0 items-center justify-between px-5 sm:px-8">
          <Brand href="/" label={t('homeLabel')} />
          <LanguageSwitcher />
        </header>
        <Questions />
      </main>
    </FluffyProvider>
  )
}

function Questions() {
  const t = useTranslations('relationship.onboarding')
  const tv = useTranslations('relationship.validation')
  const te = useTranslations('relationship.errors')
  const tc = useTranslations('common')
  const router = useRouter()
  const queryClient = useQueryClient()
  const [choice, setChoice] = useState<Choice>('create')
  const [index, setIndex] = useState(0)
  const steps = flows[choice]
  const step = steps[index]
  const isLast = index === steps.length - 1

  const newForm = useForm<CreateRelationshipFormValues>({
    resolver: zodResolver(useMemo(() => createRelationshipSchema(tv), [tv])),
    defaultValues: { relationshipName: '', startedAt: '' },
  })
  const joinForm = useForm<JoinRelationshipFormValues>({
    resolver: zodResolver(useMemo(() => createJoinRelationshipSchema(tv), [tv])),
    defaultValues: { inviteCode: '' },
  })

  const finish = async () => {
    await queryClient.refetchQueries({ queryKey: relationshipKeys.all })
    router.replace('/dashboard')
    router.refresh()
  }
  const create = useMutation({ mutationFn: createRelationship, onSuccess: finish })
  const join = useMutation({ mutationFn: ({ inviteCode }: JoinRelationshipFormValues) => joinRelationship(inviteCode), onSuccess: finish })
  const request = choice === 'create' ? create : join
  const isBusy = request.isPending || request.isSuccess // Stays busy until the dashboard opens.

  const { ref, setDistance } = useFluffySlot()
  useFeelings(faces[step], faces[step])
  useEffect(() => setDistance(FAR * (1 - index / (steps.length - 1))), [setDistance, index, steps.length])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (isBusy) return
    if (step === 'choose') return setIndex(1)
    if (step === 'name') return (await newForm.trigger('relationshipName')) && setIndex(2)
    if (step === 'date') return newForm.handleSubmit((values) => create.mutate(values))()
    return joinForm.handleSubmit((values) => join.mutate(values))()
  }

  const fields = newForm.formState.errors
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-5 pb-6 sm:px-8 sm:pb-12">
      <div className="relative h-[clamp(150px,30svh,300px)] shrink-0 sm:-mx-16">
        <FluffyPair slotRef={ref} alt={t('alt')} priority className="inset-0" />
      </div>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col pt-5 sm:flex-none">
        <StepProgress step={index + 1} total={steps.length} />
        <div key={step} className="mt-6 motion-safe:animate-deal">
          <h1 className="text-balance text-[clamp(30px,5vw,40px)] font-semibold leading-[1.08] tracking-[-0.04em]">{t(`${step}.title`)}</h1>
          <p className="mb-7 mt-3 text-[16px] leading-[1.5] text-soft">{t(`${step}.description`)}</p>
          {step === 'choose' && (
            <div role="radiogroup" aria-label={t('choose.groupLabel')} className="grid gap-3">
              {choices.map((value) => (
                <label key={value} className="relative flex cursor-pointer items-center gap-4 rounded-[28px] bg-surface p-5 outline-2 -outline-offset-2 outline-transparent transition duration-200 hover:brightness-125 has-checked:bg-surface-pink has-checked:outline-blush has-focus-visible:brightness-125">
                  <input
                    type="radio"
                    name="choice"
                    value={value}
                    checked={choice === value}
                    onChange={() => setChoice(value)}
                    className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[28px]"
                  />
                  <span aria-hidden className="size-6 shrink-0 rounded-full border-2 border-white/30 transition peer-checked:border-[7px] peer-checked:border-blush" />
                  <span className="min-w-0">
                    <span className="block text-[17px] font-semibold">{t(`choices.${value}.title`)}</span>
                    <span className="mt-0.5 block text-[15px] leading-[1.45] text-soft">{t(`choices.${value}.description`)}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {step === 'name' && (
            <TextField id="relationshipName" label={t('name.label')} placeholder="Mia & Rio" hint={t('name.hint', { min: NAME_MIN_LENGTH, max: NAME_MAX_LENGTH })} maxLength={NAME_MAX_LENGTH} autoComplete="off" autoFocus error={fields.relationshipName?.message} {...newForm.register('relationshipName')} />
          )}
          {step === 'date' && (
            <TextField id="startedAt" type="date" label={t('date.label')} min={getMinStartedAt()} max={getMaxStartedAt()} error={fields.startedAt?.message} {...newForm.register('startedAt')} />
          )}
          {step === 'join' && (
            <TextField id="inviteCode" label={t('join.label')} placeholder="A83KD92F" maxLength={8} autoComplete="off" autoCapitalize="characters" autoFocus className="uppercase tracking-[0.2em] placeholder:tracking-[0.2em]" error={joinForm.formState.errors.inviteCode?.message} {...joinForm.register('inviteCode')} />
          )}
          {index > 0 && isLast && request.error && <div className="mt-4"><Notice tone="error">{te(getRelationshipErrorKey(request.error))}</Notice></div>}
        </div>
        <div className="mt-auto flex gap-2 pt-8">
          {index > 0 && <Button variant="quiet" size="lg" onClick={() => setIndex(index - 1)} disabled={isBusy}>{tc('back')}</Button>}
          <Button type="submit" size="lg" className="flex-1" disabled={isBusy} aria-busy={isBusy}>{t(isLast ? 'submit' : 'next')}</Button>
        </div>
      </form>
    </div>
  )
}
