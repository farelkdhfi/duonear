'use client'

import type { ComponentProps } from 'react'
import { useFormatter } from 'next-intl'
import type { FieldValues, Path, UseFormRegister } from 'react-hook-form'
import { parseMoney } from '@/lib/money'
import { Field, fieldProps, inputClass } from './field'

interface MoneyFieldProps<Values extends FieldValues> extends Omit<ComponentProps<'input'>, 'name' | 'ref'> {
  id: string
  name: Path<Values>
  register: UseFormRegister<Values>
  label: string
  error?: string
}

/** An amount in rupiah. It adds the dots while somebody types, and the form gets a plain number. */
export function MoneyField<Values extends FieldValues>({ id, name, register, label, error, ...props }: MoneyFieldProps<Values>) {
  const format = useFormatter()
  const pretty = (value: string) => {
    const amount = parseMoney(value)
    return amount === undefined ? '' : format.number(amount)
  }
  const { ref, onChange, ...field } = register(name, { setValueAs: parseMoney })
  const info = { id, label, error }
  return (
    <Field {...info}>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[16px] text-soft">Rp</span>
        <input
          {...props}
          {...field}
          {...fieldProps(info)}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          ref={(input) => {
            ref(input)
            if (input) input.value = pretty(input.value)
          }}
          onChange={(event) => {
            event.target.value = pretty(event.target.value)
            return onChange(event)
          }}
          className={`${inputClass} !pl-13 tabular-nums`}
        />
      </div>
    </Field>
  )
}
