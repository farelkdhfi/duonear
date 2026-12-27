import type { ReactNode } from 'react'
import Image, { type StaticImageData } from 'next/image'

/** Shown in place of a list that has nothing in it yet. */
export function EmptyState({ image, title, description, action }: {
  image: StaticImageData
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-1 items-center gap-5">
      <Image
        src={image}
        alt=""
        sizes="112px"
        draggable={false}
        className="h-auto w-24 shrink-0 select-none transition-transform duration-300 ease-out motion-safe:hover:-rotate-6 motion-safe:hover:scale-105 sm:w-28"
      />
      <div className="min-w-0">
        <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.01em]">{title}</h3>
        <p className="mt-1 text-[15px] leading-[1.5] text-soft">{description}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}
