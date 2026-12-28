'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import wow from '@/assets/fluffy/blue-wow.webp'
import { MessagePage } from '@/components/layout/message-page'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('common')
  useEffect(() => console.error(error), [error])
  return <MessagePage image={wow} title={t('crash.title')} description={t('crash.description')} action={<Button onClick={reset}>{t('tryAgain')}</Button>} />
}
