import { useTranslations } from 'next-intl'
import { Reveal } from './reveal'

const RING = 'conic-gradient(from 210deg, #f6b0d0, #a78be8 22%, #8fc3fb 45%, #ffffff 52%, #8fc3fb 60%, #b58be0 80%, #f6b0d0)'

function Ring() {
  const cut = 'radial-gradient(closest-side, transparent 91.5%, #000 92.2%, #000 99.3%, transparent 100%)'
  return (
    <div aria-hidden className="absolute inset-0 rounded-full motion-safe:animate-[spin_26s_linear_infinite]">
      <div className="absolute inset-0 rounded-full opacity-50 blur-2xl" style={{ background: RING, maskImage: 'radial-gradient(closest-side, transparent 72%, #000 90%, #000 97%, transparent 100%)' }} />
      <div className="absolute inset-0 rounded-full" style={{ background: RING, maskImage: cut }} />
    </div>
  )
}

export function AssistantSection() {
  const t = useTranslations('landing.assistant')
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-14 overflow-x-clip px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20 lg:py-36">
      <Reveal>
        <h2 className="text-balance text-[clamp(36px,5vw,64px)] font-semibold leading-[1.03] tracking-[-0.04em]">{t('title')}</h2>
        <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.6] text-[#b3aeb7] sm:text-[18px]">{t('body')}</p>
        <p className="mt-5 text-[15px] text-[#b4d8fc]">{t('plans')}</p>
      </Reveal>

      <div className="relative mx-auto aspect-square w-full max-w-[540px]">
        <Ring />
        <div className="absolute inset-0 flex flex-col justify-center gap-4 px-[4%] sm:px-[9%]">
          <Reveal className="max-w-[80%] self-end">
            <p className="rounded-[24px] rounded-br-md bg-[#f6b0d0] px-5 py-3.5 text-[15px] leading-[1.45] text-[#1d1519] sm:text-[17px]">{t('question')}</p>
          </Reveal>
          <Reveal className="max-w-[88%] self-start" delay={0.45}>
            <p className="rounded-[24px] rounded-bl-md bg-[#29272c] px-5 py-3.5 text-[15px] leading-[1.5] text-white sm:text-[17px]">{t('answer')}</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
