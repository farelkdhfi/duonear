import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import type { StaticImageData } from 'next/image'
import { EmptyState } from '@/components/ui/empty-state'
import { Brand } from './brand'

/** A whole page that only has something to say, such as "not found". */
export function MessagePage({ image, title, description, action }: { image: StaticImageData; title: string; description: string; action: ReactNode }) {
  const t = useTranslations('landing')
  return (
    <main className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-[76px] w-full max-w-[1240px] shrink-0 items-center px-5 sm:px-8"><Brand href="/" label={t('homeLabel')} /></header>
      <div className="my-auto px-5 pb-[76px]"><EmptyState stacked image={image} title={title} description={description} action={action} /></div>
    </main>
  )
}
