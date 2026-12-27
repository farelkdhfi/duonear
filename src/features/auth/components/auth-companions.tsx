'use client'

import { useRef, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { FluffyPair, useFluffyDirector, useFluffySlot } from '@/features/landing/components/fluffy-stage'

export function AuthCompanions({ className = '' }: { className?: string }) {
  const t = useTranslations('auth.common')
  const slot = useFluffySlot()
  return (
    <div className={`relative ${className}`}>
      <FluffyPair slotRef={slot.ref} alt={t('companions')} priority className="inset-0" />
    </div>
  )
}

const isPassword = (input: HTMLInputElement) => input.autocomplete.endsWith('password')

/**
 * Lets the characters follow the form. They look at the field in use, cover
 * their eyes for a password, and peek when it is shown. This never reads what
 * is in a password field.
 */
export function WatchedForm({ children }: { children: ReactNode }) {
  const director = useFluffyDirector()
  const area = useRef<HTMLDivElement>(null)

  // Runs after React has updated the field that caused the event.
  const react = () => requestAnimationFrame(() => {
    const focused = document.activeElement
    if (!director || !area.current?.contains(focused)) return director?.setMood(null)
    // The show-password button belongs to the password field next to it.
    const input = focused?.closest('[data-field]')?.querySelector('input')
    if (!input) return director.setMood(null)
    if (isPassword(input)) return director.setMood(input.type === 'password' ? 'hide' : 'peek')
    director.setMood(null)
    const box = input.getBoundingClientRect()
    director.lookAt(box.left + Math.min(box.width - 20, 48 + input.value.length * 8), box.top + box.height / 2)
  })

  return (
    <div ref={area} onFocus={react} onBlur={react} onInput={react} onClick={react}>
      {children}
    </div>
  )
}
