import Image from 'next/image'
import { useTranslations } from 'next-intl'
import duo from '@/assets/fluffy/duo.webp'

/** Shown while a page is on its way. */
export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  const t = useTranslations('common')
  return (
    <div role="status" className={`grid place-items-center bg-primary ${fullScreen ? 'min-h-svh' : 'min-h-[70svh]'}`}>
      <Image src={duo} alt="" sizes="112px" priority draggable={false} className="h-auto w-28 motion-safe:animate-[bob_1.4s_ease-in-out_infinite]" />
      <span className="sr-only">{t('loading')}</span>
    </div>
  )
}
