'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useFormatter, useTranslations } from 'next-intl'
import { Check, Palette } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Toggle } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useMyScreenTime, useSetScreenTimeIconTheme } from '../queries'
import { getProgressToNextTier } from '../tiers'
import type { IconTheme } from '../types'
import { useIconStyle } from '../use-icon-style'
import { ICON_THEMES, THEME_COLORS, TierIcon } from './tier-icon'

const COLORS = ['#f97316', '#ef4444', '#ec4899', '#a855f7', '#3b82f6', '#14b8a6', '#22c55e', '#eab308']

const swatch = 'grid size-11 place-items-center rounded-full outline-2 outline-offset-2 outline-transparent transition active:scale-95 focus-visible:outline-blush aria-pressed:outline-white'

/** The icon that grows with the time you spend together, and how it looks. */
export function TierIconCard() {
  const t = useTranslations('screenTime')
  const format = useFormatter()
  const queryClient = useQueryClient()
  const { data } = useMyScreenTime()
  const { style, setTheme, setColor, setAnimated } = useIconStyle()
  const saveTheme = useSetScreenTimeIconTheme()
  const [hasFailed, setHasFailed] = useState(false)

  const { currentTier, nextTier, hoursUntilNextTier } = getProgressToNextTier(data?.total_seconds ?? 0)
  const theme = style.theme ?? data?.icon_theme ?? 'flame'

  function chooseTheme(next: IconTheme) {
    if (next === theme) return
    setTheme(next)
    setHasFailed(false)
    saveTheme.mutate(next, {
      onSuccess: () => queryClient.invalidateQueries({
        predicate: (query) => query.queryKey.some((part) => typeof part === 'string' && /wrapped|screen-time/i.test(part)),
      }),
      onError: () => setHasFailed(true),
    })
  }

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('title')}</h2>
      <div className="mt-4 flex items-center gap-5">
        <TierIcon level={currentTier.level} theme={theme} size={104} color={style.color} animated={style.animated} />
        <div className="min-w-0">
          <p className="text-[22px] font-semibold tracking-[-0.02em]">{currentTier.name}</p>
          <p className="mt-1 text-[15px] leading-[1.5] text-soft">
            {nextTier && hoursUntilNextTier !== null
              ? t('next', { hours: format.number(hoursUntilNextTier, { maximumFractionDigits: 1 }), tier: nextTier.name })
              : t('highest')}
          </p>
        </div>
      </div>

      <div role="group" aria-label={t('shape')} className="mt-6 grid grid-cols-4 gap-2">
        {ICON_THEMES.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === theme}
            disabled={saveTheme.isPending}
            onClick={() => chooseTheme(item)}
            className="flex flex-col items-center gap-1.5 rounded-[22px] bg-white/[0.06] pb-3 pt-3.5 text-[14px] font-medium text-soft transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blush aria-pressed:bg-white aria-pressed:text-ink"
          >
            <TierIcon level={Math.max(currentTier.level, 3)} theme={item} size={40} color={style.color} />
            {t(`shapes.${item}`)}
          </button>
        ))}
      </div>
      {hasFailed && <div className="mt-3"><Notice tone="error">{t('notSaved')}</Notice></div>}

      <div role="group" aria-label={t('color')} className="mt-5 flex flex-wrap gap-2.5">
        {[null, ...COLORS].map((color) => {
          const isSelected = (style.color?.toLowerCase() ?? null) === color
          return (
            <button key={color ?? 'default'} type="button" aria-pressed={isSelected} aria-label={color ? t('colorName', { color }) : t('defaultColor')} onClick={() => setColor(color)} className={`${swatch} text-white`} style={{ backgroundColor: color ?? THEME_COLORS[theme] }}>
              {isSelected && <Check size={17} strokeWidth={3} aria-hidden />}
            </button>
          )
        })}
        <label className={`${swatch} relative cursor-pointer bg-white/10 has-[:focus-visible]:outline-blush`}>
          <Palette size={18} aria-hidden />
          <input type="color" aria-label={t('customColor')} value={style.color ?? THEME_COLORS[theme]} onChange={(event) => setColor(event.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
      </div>
      <div className="mt-5">
        <Toggle label={t('animation')} hint={t('animationHint')} checked={style.animated} onChange={(event) => setAnimated(event.target.checked)} />
      </div>
    </Card>
  )
}
