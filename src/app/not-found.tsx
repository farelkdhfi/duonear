import { useTranslations } from 'next-intl'
import wow from '@/assets/fluffy/pink-wow.webp'
import { MessagePage } from '@/components/layout/message-page'
import { ButtonLink } from '@/components/ui/button'

export default function NotFound() {
  const t = useTranslations('common.notFound')
  return <MessagePage image={wow} title={t('title')} description={t('description')} action={<ButtonLink href="/">{t('action')}</ButtonLink>} />
}
