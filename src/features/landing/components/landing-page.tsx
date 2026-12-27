import localFont from 'next/font/local'
import { useTranslations } from 'next-intl'
import { AssistantSection } from './assistant-section'
import { ClosingSection } from './closing-section'
import { CountdownCard, DrawCard, MoodCard, PlannerCard, QnaCard, SavingsCard } from './feature-cards'
import { FluffyProvider } from './fluffy-stage'
import { LandingHeader } from './landing-header'
import { LandingMotion } from './landing-motion'
import { Reveal } from './reveal'
import { StorySection } from './story-section'

const inter = localFont({
  src: '../../../assets/fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
})

export function LandingPage() {
  const t = useTranslations('landing')
  return (
    <LandingMotion>
      <FluffyProvider>
        <LandingHeader />
        <main className={`${inter.className} overflow-x-clip bg-primary text-white antialiased`}>
          <StorySection />

          <section id="features" className="mx-auto max-w-[1240px] px-5 pb-10 pt-24 sm:px-8 lg:pt-36">
            <Reveal>
              <h2 className="max-w-[15ch] text-balance text-[clamp(36px,5vw,64px)] font-semibold leading-[1.03] tracking-[-0.04em]">
                {t('features.title')}
              </h2>
              <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.6] text-[#b3aeb7] sm:text-[18px]">{t('features.body')}</p>
            </Reveal>
            <div className="mt-12 grid gap-4 lg:mt-16 lg:grid-cols-6 lg:gap-5">
              <CountdownCard className="lg:col-span-4" />
              <QnaCard className="lg:col-span-2" />
              <SavingsCard className="lg:col-span-2" />
              <MoodCard className="lg:col-span-4" />
              <PlannerCard className="lg:col-span-3" />
              <DrawCard className="lg:col-span-3" />
            </div>
            <p className="mt-6 text-[15px] leading-[1.6] text-[#aaa6ae]">{t('features.more')}</p>
          </section>

          <AssistantSection />
          <ClosingSection />
        </main>
      </FluffyProvider>
    </LandingMotion>
  )
}
