import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import logo from '@/assets/logo-white.png'
import { LanguageSwitcher } from '@/components/language-switcher'
import { FluffyProvider } from '@/features/landing/components/fluffy-stage'
import { inter } from '@/lib/inter'
import { AuthCompanions, WatchedForm } from './auth-companions'

const accents = { login: 'text-[#f6b0d0]', register: 'text-[#b4d8fc]' }

const legalLink = 'text-[#d2cdd5] underline-offset-4 hover:underline'

/** The frame around the login and register forms, in the style of the landing page. */
export function AuthShell({ page, children }: { page: 'login' | 'register'; children: ReactNode }) {
  const t = useTranslations(`auth.${page}`)
  const tl = useTranslations('landing')
  const link = (href: string, className = legalLink) =>
    function LegalLink(chunks: ReactNode) {
      return <Link href={href} className={className}>{chunks}</Link>
    }
  const switchPage = 'font-semibold text-white underline-offset-4 hover:underline'

  return (
    <FluffyProvider>
      <main className={`${inter.className} flex min-h-svh flex-col overflow-x-clip bg-primary text-white antialiased`}>
        <header className="mx-auto flex h-[76px] w-full max-w-[1240px] shrink-0 items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label={tl('homeLabel')} className="flex items-center gap-1">
            <Image src={logo} alt="" width={26} height={26} priority className="h-6 w-6 object-contain" />
            <span className="text-[16px] font-semibold tracking-wide">DUONEAR</span>
          </Link>
          <LanguageSwitcher />
        </header>

        <div className="mx-auto grid w-full max-w-[1240px] flex-1 px-5 pb-5 sm:px-8 max-lg:content-start lg:grid-cols-[1.12fr_1fr] lg:gap-14">
          <section className="flex flex-col lg:pt-[clamp(12px,5svh,56px)]">
            <div className="hidden text-center lg:block">
              <p className="text-[clamp(44px,4.6vw,68px)] font-semibold leading-[1.02] tracking-[-0.045em]">
                {t.rich('headline', {
                  line: (chunks) => <span className="block">{chunks}</span>,
                  accent: (chunks) => <span className={accents[page]}>{chunks}</span>,
                })}
              </p>
              <p className="mx-auto mt-4 max-w-[44ch] text-balance text-[16px] leading-[1.55] text-[#aaa6ae]">{t('subtitle')}</p>
            </div>
            <AuthCompanions className="h-[clamp(140px,25svh,260px)] lg:-mx-6 lg:h-auto lg:min-h-[300px] lg:flex-1" />
          </section>

          <section className="flex flex-col justify-center lg:py-6">
            <div className="mx-auto w-full max-w-[460px] lg:rounded-[32px] lg:bg-[#1b1a1d] lg:p-10">
              <h1 className="mb-6 text-center text-[32px] font-semibold leading-tight tracking-[-0.04em] lg:text-left">
                {t('title')}
              </h1>
              <WatchedForm>{children}</WatchedForm>
              <p className="mt-6 text-center text-[13px] leading-[1.6] text-[#9d99a2]">
                {page === 'login'
                  ? t.rich('legal', { terms: link('/terms'), privacy: link('/policy'), signup: link('/register', switchPage) })
                  : t.rich('legal', { terms: link('/terms'), privacy: link('/policy'), signin: link('/login', switchPage) })}
              </p>
            </div>
          </section>
        </div>
      </main>
    </FluffyProvider>
  )
}
