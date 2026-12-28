import type { ComponentProps, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

/** 16px text keeps iPhones from zooming in on focus. */
export const inputLook = 'w-full bg-white/[0.07] text-[16px] text-white outline-2 -outline-offset-2 outline-transparent transition placeholder:text-[#8f8b94] hover:bg-white/10 focus:outline-blush aria-invalid:outline-[#ff8fa8] disabled:cursor-not-allowed disabled:opacity-50'

export const inputClass = `h-13 rounded-full px-5 ${inputLook}`

interface FieldInfo {
  id: string
  label?: string
  hint?: ReactNode
  error?: string
}

/** Connects an input to its label, hint, and error for screen readers. */
export const fieldProps = ({ id, hint, error }: FieldInfo) => ({
  id,
  'aria-invalid': !!error,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
})

export function Field({ id, label, hint, error, children }: FieldInfo & { children: ReactNode }) {
  return (
    <div className="min-w-0">
      {label && <label htmlFor={id} className="mb-2 block text-[14px] font-medium text-[#c4bfc8]">{label}</label>}
      {children}
      {error
        ? <p id={`${id}-error`} className="mt-2 text-[14px] font-medium text-[#ff9db2]">{error}</p>
        : hint && <p id={`${id}-hint`} className="mt-2 text-[14px] text-faint">{hint}</p>}
    </div>
  )
}

type With<Tag extends 'input' | 'textarea' | 'select'> = FieldInfo & Omit<ComponentProps<Tag>, 'id'>

export function TextField({ id, label, hint, error, className = '', ...props }: With<'input'>) {
  const info = { id, label, hint, error }
  return (
    <Field {...info}>
      <input {...fieldProps(info)} {...props} className={`${inputClass} ${className}`} />
    </Field>
  )
}

export function TextArea({ id, label, hint, error, className = '', rows = 3, ...props }: With<'textarea'>) {
  const info = { id, label, hint, error }
  return (
    <Field {...info}>
      <textarea {...fieldProps(info)} rows={rows} {...props} className={`block resize-y rounded-[24px] px-5 py-4 leading-[1.5] ${inputLook} ${className}`} />
    </Field>
  )
}

export function SelectField({ id, label, hint, error, options, className = '', ...props }: With<'select'> & {
  options: { value: string; label: string }[]
}) {
  const info = { id, label, hint, error }
  return (
    <Field {...info}>
      <div className="relative">
        <select {...fieldProps(info)} {...props} className={`${inputClass} appearance-none !pr-12 ${className}`}>
          {options.map((option) => <option key={option.value} value={option.value} className="bg-surface">{option.label}</option>)}
        </select>
        <ChevronDown size={18} aria-hidden className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-soft" />
      </div>
    </Field>
  )
}

export function Toggle({ label, hint, ...props }: Omit<ComponentProps<'input'>, 'type'> & { label: string; hint?: string }) {
  return (
    <label className="relative flex min-h-13 cursor-pointer items-center justify-between gap-4 rounded-[26px] bg-white/[0.07] py-2 pl-5 pr-3 transition hover:bg-white/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blush">
      <span>
        <span className="block text-[16px] leading-tight">{label}</span>
        {hint && <span className="text-[14px] text-faint">{hint}</span>}
      </span>
      <input type="checkbox" {...props} className="peer sr-only" />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-white/15 transition after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-blush peer-checked:after:translate-x-5 peer-checked:after:bg-ink" />
    </label>
  )
}

/** A slider with its value next to the label. */
export function RangeField({ id, label, value, min, max, minLabel, maxLabel, tone = 'blue', error, ...props }: FieldInfo & Omit<ComponentProps<'input'>, 'id' | 'value' | 'min' | 'max'> & {
  value: number
  min: number
  max: number
  minLabel: string
  maxLabel: string
  tone?: 'pink' | 'blue'
}) {
  const share = ((value - min) / (max - min)) * 100
  const color = tone === 'pink' ? 'var(--color-blush)' : '#9ccbfb'
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[17px] font-medium">{label}</label>
        <output htmlFor={id} className="text-[22px] font-semibold tabular-nums" style={{ color }}>{value}</output>
      </div>
      <input
        {...props}
        id={id}
        type="range"
        min={min}
        max={max}
        aria-invalid={!!error}
        style={{ background: `linear-gradient(90deg, ${color} ${share}%, rgb(255 255 255 / 0.12) ${share}%)` }}
        className="mt-3 h-3 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blush [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-110"
      />
      <div className="mt-2.5 flex justify-between text-[14px] text-faint">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
      {error && <p className="mt-2 text-[14px] font-medium text-[#ff9db2]">{error}</p>}
    </div>
  )
}
