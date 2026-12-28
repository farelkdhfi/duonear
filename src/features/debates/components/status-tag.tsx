import { useTranslations } from 'next-intl'
import { Tag } from '@/components/ui/tag'
import type { Debate } from '../types'

export function StatusTag({ status }: { status: Debate['status'] }) {
  const t = useTranslations('debates.status')
  return <Tag tone={status === 'pending_verdict' ? 'warning' : 'plain'}>{t(status)}</Tag>
}
