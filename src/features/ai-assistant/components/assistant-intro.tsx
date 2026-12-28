import { useTranslations } from 'next-intl'
import { AiMark } from '@/components/ai-wave/ai-mark'
import { AiWave } from '@/components/ai-wave/ai-wave'
import { Page } from '@/components/layout/page'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DAILY_MESSAGES } from '../access'
import { UserMessage } from './message'

/** What the assistant does, for people whose plan does not include it. */
export function AssistantIntro() {
  const t = useTranslations('aiAssistant')
  return (
    <Page title={t('title')} description={t('intro.description')}>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6 sm:p-8">
          <h2 className="mb-5 text-[17px] font-semibold">{t('intro.example')}</h2>
          <UserMessage>{t('intro.question')}</UserMessage>
          <div className="mt-5 flex items-start gap-3">
            <AiMark className="w-12" />
            <p className="min-w-0 flex-1 pt-1 text-[16px] leading-[1.6]">{t('intro.answer')}</p>
          </div>
        </Card>
        <Card surface="lilac" className="flex flex-col p-6 sm:p-8">
          <AiWave className="-ml-4 w-44" />
          <h2 className="mt-5 text-balance text-[26px] font-semibold leading-[1.15] tracking-[-0.03em]">{t('intro.title')}</h2>
          <p className="mb-7 mt-2 text-[16px] leading-[1.55] text-[#cfc6e0]">{t('intro.plans', { plus: DAILY_MESSAGES.plus, pro: DAILY_MESSAGES.pro })}</p>
          <ButtonLink href="/subscription/plan" size="lg" className="mt-auto self-start">{t('seePlans')}</ButtonLink>
        </Card>
      </div>
    </Page>
  )
}
