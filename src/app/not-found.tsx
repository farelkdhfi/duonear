import { useTranslations } from 'next-intl'
import { MessagePage } from '@/components/layout/message-page'
import { ButtonLink } from '@/components/ui/button'

export default function NotFound() {
  const t = useTranslations('common.notFound')
  return <MessagePage object="compass" title={t('title')} description={t('description')} action={<ButtonLink href="/">{t('action')}</ButtonLink>} />
}
