import { useTranslations } from 'next-intl'
import { Brand } from '@/components/layout/brand'
import { LanguageSwitcher } from '@/components/language-switcher'
import { StartLink } from './start-link'

export function LandingHeader() {
  const t = useTranslations('landing')
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-linear-to-b from-primary from-55% to-transparent pb-7 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="pointer-events-auto mx-auto flex h-12 max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Brand href="/" label={t('homeLabel')} />
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <StartLink variant="quiet">{t('signIn')}</StartLink>
        </div>
      </div>
    </header>
  )
}
