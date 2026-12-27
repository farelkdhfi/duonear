'use client'

import { createClient } from '@/lib/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, LockKeyhole, Mail, User, UserRound } from 'lucide-react'
import { useMemo, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { createRegisterSchema, type RegisterFormValues } from '../schemas'

import { register as registerUser } from '../api'
import { getAuthErrorKey } from '../errors'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { AuthField, GoogleButton, OrDivider, PasswordField } from './auth-ui'

type Step = 1 | 2 | 3 | 4 | 5 | 6

const totalSteps = 6

export default function RegisterForm() {
  const t = useTranslations('auth.register')
  const te = useTranslations('auth.errors')
  const tc = useTranslations('auth.common')
  const tv = useTranslations('auth.validation')
  const schema = useMemo(() => createRegisterSchema(tv), [tv])

  const router = useRouter()
  const supabase = createClient()

  const [isNavigating, startTransition] = useTransition()
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false)

  const [step, setStep] = useState<Step>(1)

  const [isGoogleLoading, setIsGoogleLoading] =
    useState(false)

  const {
    register,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
  })

  const registerMutation = useMutation({
    mutationFn: registerUser,

    onSuccess: (data) => {
      if (data.session) {
        startTransition(() => {
          router.replace('/dashboard')
        })
      } else {
        // tidak ada session: kemungkinan email confirmation aktif
        setNeedsEmailConfirmation(true)
      }
    },
  })

  const isSubmitting = registerMutation.isPending || isNavigating

  async function handleNext() {
    if (step === 1) {
      setStep(2)
      return
    }

    const fieldsByStep: Record<
      Exclude<Step, 1>,
      keyof RegisterFormValues | (keyof RegisterFormValues)[]
    > = {
      2: 'username',
      3: 'displayName',
      4: 'email',
      5: 'password',
      6: 'confirmPassword',
    }

    const fields = fieldsByStep[step]

    const valid = await trigger(fields)

    if (!valid) {
      return
    }

    if (step < totalSteps) {
      setStep((current) => (current + 1) as Step)
    }
  }

  function handleBack() {
    if (step === 1) {
      return
    }

    setStep((current) => (current - 1) as Step)
  }

  function onSubmit(values: RegisterFormValues) {
    registerMutation.mutate(values)
  }

  async function handleGoogleSignUp() {
    setIsGoogleLoading(true)

    const { error } =
      await supabase.auth.signInWithOAuth({
        provider: 'google',

        options: {
          redirectTo:
            `${window.location.origin}/auth/callback`,
        },
      })

    if (error) {
      console.error(
        'Google sign up error:',
        error,
      )

      setIsGoogleLoading(false)
    }
  }

  const stepKeys = {
    1: 'method',
    2: 'username',
    3: 'displayName',
    4: 'email',
    5: 'password',
    6: 'confirmPassword',
  } as const

  return (
    <div>
      {step > 1 && (
        <div className="mb-7 flex items-center gap-2">
          <div aria-hidden className="flex flex-1 gap-1.5">
            {Array.from({ length: totalSteps - 1 }, (_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${step >= index + 2 ? 'bg-blush' : 'bg-white/10'}`}
              />
            ))}
          </div>
          <span className="ml-2 text-[14px] tabular-nums text-soft">{step - 1} / {totalSteps - 1}</span>
        </div>
      )}

      <h2 id="step-title" className="text-[22px] font-semibold leading-snug tracking-[-0.02em]">
        {t(`steps.${stepKeys[step]}.title`)}
      </h2>
      <p className="mt-1.5 text-[15px] leading-[1.55] text-soft">{t(`steps.${stepKeys[step]}.description`)}</p>

      {step === 1 && (
        <div className="mt-6 space-y-5">
          <GoogleButton loading={isGoogleLoading} onClick={handleGoogleSignUp} />
          <OrDivider />
          <Button size="lg" onClick={handleNext} disabled={isGoogleLoading} className="w-full">
            {t('signUpWithEmail')}
          </Button>
        </div>
      )}

      {step > 1 && (
        <form
          onSubmit={(event) => {
            if (step === totalSteps) return handleSubmit(onSubmit)(event)
            // Enter moves on to the next step.
            event.preventDefault()
            return handleNext()
          }}
          className="mt-6 space-y-5"
        >
          {step === 2 && (
            <AuthField
              id="username"
              icon={User}
              error={errors.username?.message}
              aria-labelledby="step-title"
              autoFocus
              type="text"
              autoComplete="username"
              placeholder="farel"
              {...register('username')}
            />
          )}
          {step === 3 && (
            <AuthField
              id="displayName"
              icon={UserRound}
              error={errors.displayName?.message}
              aria-labelledby="step-title"
              autoFocus
              type="text"
              autoComplete="name"
              placeholder="Farel Kadhafi"
              {...register('displayName')}
            />
          )}
          {step === 4 && (
            <AuthField
              id="email"
              icon={Mail}
              error={errors.email?.message}
              aria-labelledby="step-title"
              autoFocus
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
            />
          )}
          {step === 5 && (
            <PasswordField
              key="password"
              id="password"
              icon={LockKeyhole}
              error={errors.password?.message}
              aria-labelledby="step-title"
              autoFocus
              autoComplete="new-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
              {...register('password')}
            />
          )}
          {step === 6 && (
            <PasswordField
              key="confirmPassword"
              id="confirmPassword"
              icon={LockKeyhole}
              error={errors.confirmPassword?.message}
              aria-labelledby="step-title"
              autoFocus
              autoComplete="new-password"
              showLabel={t('showConfirmPassword')}
              hideLabel={t('hideConfirmPassword')}
              {...register('confirmPassword')}
            />
          )}

          {registerMutation.error && (
            <Notice tone="error">{te(getAuthErrorKey(registerMutation.error))}</Notice>
          )}
          {needsEmailConfirmation && <Notice tone="info">{t('emailConfirmation')}</Notice>}

          <div className="flex gap-3">
            <Button
              size="iconLg"
              variant="quiet"
              onClick={handleBack}
              disabled={registerMutation.isPending}
              aria-label={t('goBack')}
            >
              <ArrowLeft size={18} />
            </Button>
            {step < totalSteps ? (
              <Button size="lg" key="next" onClick={handleNext} disabled={registerMutation.isPending} className="flex-1">
                {t('continue')}
              </Button>
            ) : (
              <Button size="lg" key="submit" type="submit" disabled={isSubmitting || needsEmailConfirmation} className="flex-1">
                {isSubmitting && <Loader2 size={17} className="animate-spin" />}
                {isSubmitting ? t('creatingAccount') : t('createAccount')}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
