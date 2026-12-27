import type { ReactNode } from 'react'
import type { StaticImageData } from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card, type Surface } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'

interface SummaryCardProps {
  name: 'planner' | 'goals' | 'debates' | 'qna'
  href: string
  surface?: Surface
  /** The character that fills the card while there is nothing in it. */
  emptyImage: StaticImageData
  query: { isLoading: boolean; error?: Error | null; refetch?: () => unknown }
  isEmpty: boolean
  actions?: ReactNode
  children?: ReactNode
}

/** One feature on the dashboard, including its loading, error, and empty states. */
export function SummaryCard({ name, href, surface, emptyImage, query, isEmpty, actions, children }: SummaryCardProps) {
  const t = useTranslations(`dashboard.${name}`)
  const tc = useTranslations('common')
  return (
    <Card surface={surface} aria-busy={query.isLoading} className="flex min-h-[248px] flex-col p-5 sm:p-7">
      <div className="mb-5 flex min-h-10 items-center justify-between gap-3">
        <h2 className="text-[21px] font-semibold leading-tight tracking-[-0.02em]">{t('title')}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <ButtonLink href={href} variant="quiet" size="icon" aria-label={t('open')}>
            <ArrowRight size={18} aria-hidden />
          </ButtonLink>
        </div>
      </div>
      {query.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      ) : query.error ? (
        <div role="alert" className="my-auto">
          <p className="text-[16px] font-medium">{t('loadError')}</p>
          <Button variant="quiet" size="sm" className="mt-3" onClick={() => query.refetch?.()}>
            {tc('tryAgain')}
          </Button>
        </div>
      ) : isEmpty ? (
        <EmptyState
          image={emptyImage}
          title={t('emptyTitle')}
          description={t('emptyDescription')}
          action={<ButtonLink href={href} size="sm">{t('emptyAction')}</ButtonLink>}
        />
      ) : (
        children
      )}
    </Card>
  )
}
