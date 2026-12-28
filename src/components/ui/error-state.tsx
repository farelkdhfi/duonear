import { useTranslations } from 'next-intl'
import { Button } from './button'

/** Says what could not be loaded and offers another try. */
export function ErrorState({ title, onRetry, className = '' }: { title: string; onRetry?: () => unknown; className?: string }) {
  const t = useTranslations('common')
  return (
    <div role="alert" className={className}>
      <p className="text-[16px] font-medium">{title}</p>
      {onRetry && <Button variant="quiet" size="sm" className="mt-3" onClick={() => void onRetry()}>{t('tryAgain')}</Button>}
    </div>
  )
}
