import Image from 'next/image'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import logo from '@/assets/logo-white.png'
import { LanguageSwitcher } from '@/components/language-switcher'
import { StartLink } from './start-link'

export function LandingHeader() {
  const t = useTranslations('landing')
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-linear-to-b from-primary from-55% to-transparent pb-7 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="pointer-events-auto mx-auto flex h-12 max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label={t('homeLabel')} className="flex items-center gap-1">
          <Image src={logo} alt="" width={26} height={26} priority className="h-6 w-6 object-contain" />
          <span className="text-[16px] font-semibold tracking-wide text-white">DUONEAR</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <StartLink variant="quiet">{t('signIn')}</StartLink>
        </div>
      </div>
    </header>
  )
}
