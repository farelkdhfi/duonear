import { useTranslations } from 'next-intl'
import { AiWave } from '@/components/ai-wave/ai-wave'
import type { AiPersona, DebateMessage } from '../types'
import { PointList } from './point-list'

/** The last word of a debate. The only light card in the room, so nobody misses it. */
export function Verdict({ message, persona }: { message: DebateMessage; persona: AiPersona }) {
  const t = useTranslations('debates.message')
  const analysis = message.ai_analysis
  return (
    <article className="mt-24 flow-root rounded-[36px] bg-lilac px-6 pb-7 text-[#231b35] motion-safe:animate-deal sm:px-10 sm:pb-10">
      <AiWave look={persona} className="mx-auto -mt-16 w-32 rounded-full bg-primary sm:w-36" />
      <h2 className="mt-3 text-center text-[clamp(26px,3.6vw,34px)] font-semibold tracking-[-0.035em]">{t('verdict')}</h2>
      <p className="mx-auto mt-4 max-w-[60ch] whitespace-pre-line break-words text-[18px] leading-[1.6]">{analysis?.summary ?? message.content}</p>
      {analysis?.common_ground && (
        <section className="mt-7 rounded-[28px] bg-white/55 p-5 sm:p-6">
          <h3 className="mb-1.5 text-[15px] font-semibold">{t('commonGround')}</h3>
          <p className="break-words text-[18px] font-medium leading-[1.5] tracking-[-0.01em]">{analysis.common_ground}</p>
        </section>
      )}
      {analysis && (
        <div className="mt-7 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <PointList title={t('facts')} points={analysis.facts} />
          <PointList title={t('perspectives')} points={analysis.opinions} />
        </div>
      )}
      {analysis?.stronger_argument && (
        <section className="mt-7">
          <h3 className="mb-1.5 text-[15px] font-semibold">{t('strongerArgument')}</h3>
          <p className="break-words text-[16px] leading-[1.55]">{analysis.stronger_argument}</p>
        </section>
      )}
      <p className="mt-7 text-[14px] text-[#5c5178]">{t('disclaimer')}</p>
    </article>
  )
}
