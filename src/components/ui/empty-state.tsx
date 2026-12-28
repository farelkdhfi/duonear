import type { ReactNode } from 'react'
import Image, { type StaticImageData } from 'next/image'

/** Shown in place of a list that has nothing in it yet. */
export function EmptyState({ image, title, description, action, stacked = false }: {
  image: StaticImageData
  title: string
  description: string
  action?: ReactNode
  /** Centres everything, for a page that has nothing else to show. */
  stacked?: boolean
}) {
  return (
    <div className={stacked ? 'mx-auto flex max-w-[420px] flex-col items-center py-8 text-center' : 'flex flex-1 items-center gap-5'}>
      <Image
        src={image}
        alt=""
        sizes="160px"
        draggable={false}
        className={`h-auto shrink-0 select-none transition-transform duration-300 ease-out motion-safe:hover:-rotate-6 motion-safe:hover:scale-105 ${stacked ? 'mb-5 w-36' : 'w-24 sm:w-28'}`}
      />
      <div className="min-w-0">
        <h3 className={`font-semibold leading-snug tracking-[-0.01em] ${stacked ? 'text-[22px]' : 'text-[17px]'}`}>{title}</h3>
        <p className="mt-1 text-[15px] leading-[1.5] text-soft">{description}</p>
        {action && <div className={stacked ? 'mt-6' : 'mt-4'}>{action}</div>}
      </div>
    </div>
  )
}
