import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import idMessages from '../../../messages/id.json'
import enMessages from '../../../messages/en.json'

export function TestLocale({ children, locale = 'id' }: { children: ReactNode; locale?: 'id' | 'en' }) {
  return <NextIntlClientProvider locale={locale} messages={locale === 'en' ? enMessages : idMessages} timeZone="Asia/Jakarta">{children}</NextIntlClientProvider>
}
