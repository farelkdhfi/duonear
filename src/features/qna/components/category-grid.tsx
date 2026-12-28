'use client'

import Image, { type StaticImageData } from 'next/image'
import { useTranslations } from 'next-intl'
import blueCurious from '@/assets/fluffy/blue-curious.webp'
import blueLaugh from '@/assets/fluffy/blue-laugh.webp'
import duo from '@/assets/fluffy/duo-large.webp'
import pinkGiggle from '@/assets/fluffy/pink-giggle.webp'
import pinkHello from '@/assets/fluffy/pink-hello.webp'
import { cardClass, type Surface } from '@/components/ui/card'
import { Notice } from '@/components/ui/notice'
import { getQnaErrorKey } from '../errors'
import { useStartNewQna } from '../queries'
import type { QnaCategory } from '../types'

const categories: { id: QnaCategory; image: StaticImageData; surface: Surface; wide?: boolean }[] = [
  { id: 'love_and_us', image: duo, surface: 'plain', wide: true },
  { id: 'deep_talk', image: blueCurious, surface: 'blue' },
  { id: 'future', image: pinkHello, surface: 'pink' },
  { id: 'memories', image: pinkGiggle, surface: 'plain' },
  { id: 'fun_and_random', image: blueLaugh, surface: 'blue' },
]

/** Every category is a button that starts a session with a random question. */
export function CategoryGrid() {
  const t = useTranslations('qna')
  const { mutate, variables, isPending, error } = useStartNewQna()
  return (
    <>
      {error && <div className="mb-4"><Notice tone="error">{t(`errors.${getQnaErrorKey(error)}`)}</Notice></div>}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {categories.map(({ id, image, surface, wide }) => {
          const isStarting = isPending && variables === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => mutate(id)}
              disabled={isPending}
              aria-busy={isStarting}
              className={cardClass(surface, `group flex items-center justify-between gap-4 overflow-hidden p-5 text-left transition duration-200 enabled:hover:brightness-125 enabled:active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blush disabled:not-aria-busy:opacity-50 sm:min-h-[260px] sm:p-7 ${wide ? 'sm:col-span-2' : 'sm:flex-col sm:items-stretch'}`)}
            >
              <span className="min-w-0 sm:self-end sm:mt-auto sm:order-last sm:w-full">
                <span className="block text-[22px] font-semibold leading-tight tracking-[-0.03em] sm:text-[26px]">{t(`categories.${id}.name`)}</span>
                <span className="mt-1.5 block text-[15px] leading-[1.45] text-soft">{isStarting ? t('picker.preparing') : t(`categories.${id}.description`)}</span>
              </span>
              <Image
                src={image}
                alt=""
                sizes={wide ? '320px' : '144px'}
                priority={wide}
                draggable={false}
                className={`h-auto shrink-0 select-none transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-105 ${wide ? 'w-28 sm:order-last sm:w-[46%] sm:max-w-[300px]' : 'w-20 sm:w-32'}`}
              />
            </button>
          )
        })}
      </div>
    </>
  )
}
