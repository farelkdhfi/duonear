'use client'

import { createClient } from '@/lib/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Loader2, LockKeyhole, Mail } from 'lucide-react'
import { useMemo, useState, useTransition } from 'react'
import { createLoginSchema, type LoginFormValues } from '../schemas'

import { login } from '../api'
import { useTranslations } from 'next-intl'
import { getAuthErrorKey } from '../errors'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { AuthField, GoogleButton, OrDivider, PasswordField } from './auth-ui'

export default function LoginForm() {

  const t = useTranslations('auth.login')
  const te = useTranslations('auth.errors')
  const tc = useTranslations('auth.common')
  const tv = useTranslations('auth.validation')
  const schema = useMemo(() => createLoginSchema(tv), [tv])

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
  })

  const router = useRouter()
  const supabase = createClient()
  const [isNavigating, startTransition] = useTransition()

  const [isGoogleLoading, setIsGoogleLoading] =
    useState(false)


  const loginMutation = useMutation({
    mutationFn: login,

    onSuccess: () => {
      startTransition(() => {
        router.replace('/dashboard')
      })
    },
  })

  const isSubmitting = loginMutation.isPending || isNavigating


  function onSubmit(
    values: LoginFormValues,
  ) {
    loginMutation.mutate(values)
  }

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      console.error('Google sign in error:', error)
      setIsGoogleLoading(false)
    }
    // kalau sukses, browser akan redirect ke Google,
    // jadi tidak perlu setIsGoogleLoading(false) di sini
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <AuthField
          id="email"
          icon={Mail}
          label={tc('email')}
          error={errors.email?.message}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register('email')}
        />
        <PasswordField
          id="password"
          icon={LockKeyhole}
          label={tc('password')}
          error={errors.password?.message}
          autoComplete="current-password"
          showLabel={tc('showPassword')}
          hideLabel={tc('hidePassword')}
          {...register('password')}
        />

        {loginMutation.error && (
          <Notice tone="error">{te(getAuthErrorKey(loginMutation.error))}</Notice>
        )}

        <Button size="lg" type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 size={17} className="animate-spin" />}
          {isSubmitting ? t('signingIn') : t('signIn')}
        </Button>
      </form>

      <OrDivider />
      <GoogleButton loading={isGoogleLoading} disabled={isSubmitting} onClick={handleGoogleSignIn} />
    </div>
  )
}
