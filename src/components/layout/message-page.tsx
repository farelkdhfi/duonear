import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import type { ObjectName } from '@/components/objects/object-image'
import { EmptyState } from '@/components/ui/empty-state'
import { Brand } from './brand'

/** A whole page that only has something to say, such as "not found". */
export function MessagePage({ object, title, description, action }: { object: ObjectName; title: string; description: string; action: ReactNode }) {
  const t = useTranslations('landing')
  return (
    <main className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-[76px] w-full max-w-[1240px] shrink-0 items-center px-5 sm:px-8"><Brand href="/" label={t('homeLabel')} /></header>
      <div className="my-auto px-5 pb-[76px]"><EmptyState stacked object={object} title={title} description={description} action={action} /></div>
    </main>
  )
}
