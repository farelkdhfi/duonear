import type { ReactNode } from 'react'
import { ObjectImage, type ObjectName } from '@/components/objects/object-image'

/** Shown in place of a list that has nothing in it yet. */
export function EmptyState({ object, title, description, action, stacked = false }: {
  object: ObjectName
  title: string
  description: string
  action?: ReactNode
  /** Centres everything, for a page that has nothing else to show. */
  stacked?: boolean
}) {
  return (
    <div className={stacked ? 'mx-auto flex max-w-[420px] flex-col items-center py-8 text-center' : 'flex flex-1 items-center gap-5'}>
      <ObjectImage name={object} className={stacked ? 'mb-5 w-40' : 'w-24 sm:w-28'} />
      <div className="min-w-0">
        <h3 className={`font-semibold leading-snug tracking-[-0.01em] ${stacked ? 'text-[22px]' : 'text-[17px]'}`}>{title}</h3>
        <p className="mt-1 text-[15px] leading-[1.5] text-soft">{description}</p>
        {action && <div className={stacked ? 'mt-6' : 'mt-4'}>{action}</div>}
      </div>
    </div>
  )
}
