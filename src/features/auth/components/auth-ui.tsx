'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import { Eye, EyeOff, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6b0d0]'

const variants = {
  primary: 'bg-white font-semibold text-[#141214] hover:bg-[#fbd9e8]',
  quiet: 'bg-white/10 font-medium text-white hover:bg-white/[0.16]',
}

export function AuthButton({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-13 items-center justify-center gap-2.5 rounded-full text-[16px] transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 ${focus} ${variants[variant]} ${className}`}
    />
  )
}

interface FieldProps extends ComponentProps<'input'> {
  id: string
  icon: LucideIcon
  label?: string
  error?: string
}

export function AuthField({ id, icon: Icon, label, error, children, className = '', ...props }: FieldProps & { children?: ReactNode }) {
  return (
    <div>
      {label && <label htmlFor={id} className="mb-2 block text-[14px] font-medium text-[#c4bfc8]">{label}</label>}
      <div data-field className="relative">
        <Icon size={18} aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#9d99a2]" />
        {/* 16px text keeps iPhones from zooming in on focus. */}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
          className={`h-13 w-full rounded-full bg-white/[0.07] pl-13 pr-5 text-[16px] text-white outline-2 -outline-offset-2 outline-transparent transition placeholder:text-[#8f8b94] hover:bg-white/10 focus:outline-[#f6b0d0] aria-invalid:outline-[#ff8fa8] ${className}`}
        />
        {children}
      </div>
      {error && <p id={`${id}-error`} className="mt-2 text-[14px] font-medium text-[#ff9db2]">{error}</p>}
    </div>
  )
}

export function PasswordField({ showLabel, hideLabel, ...props }: Omit<FieldProps, 'type'> & { showLabel: string; hideLabel: string }) {
  const [shown, setShown] = useState(false)
  return (
    <AuthField {...props} type={shown ? 'text' : 'password'} placeholder="••••••••" className="pr-14">
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? hideLabel : showLabel}
        className={`absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-[#b3aeb7] transition hover:bg-white/10 hover:text-white ${focus}`}
      >
        {shown ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </AuthField>
  )
}

export function AuthNotice({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[20px] px-5 py-3.5 text-[14px] font-medium leading-[1.5] ${tone === 'error' ? 'bg-[#43202b] text-[#ffc2cf]' : 'bg-[#1c3044] text-[#c3e0ff]'}`}
    >
      {children}
    </p>
  )
}

export function OrDivider() {
  const t = useTranslations('auth.common')
  return (
    <div className="flex items-center gap-4 text-[14px] text-[#9d99a2]">
      <span className="h-px flex-1 bg-white/10" />
      {t('or')}
      <span className="h-px flex-1 bg-white/10" />
    </div>
  )
}

export function GoogleButton({ loading, disabled, onClick }: { loading: boolean; disabled?: boolean; onClick: () => void }) {
  const t = useTranslations('auth.common')
  return (
    <AuthButton variant="quiet" onClick={onClick} disabled={loading || disabled} className="w-full">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
        <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
        <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
        <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 01-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
      </svg>
      {loading ? t('connecting') : t('continueWithGoogle')}
    </AuthButton>
  )
}
