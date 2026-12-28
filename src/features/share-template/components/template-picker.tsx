'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Lock } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/button'
import { useMySubscription } from '@/features/subscription/queries'
import { getActivePlanType } from '@/features/subscription/utils'
import { TEMPLATE_PRESETS } from '../presets'
import { useTemplatePreference, useUpsertTemplatePreference } from '../queries'
import { canAccessTemplate } from '../types'

const DEFAULT_PRESET = 'sunset'
const DEFAULT_COLORS = { from: '#ec4899', via: '#fb7185', to: '#fdba74' }
const stops = ['from', 'via', 'to'] as const

/** Chooses the colours of the shared cards. The choice is saved for both people. */
export function TemplatePicker({ relationshipId }: { relationshipId: string }) {
  const t = useTranslations('common.template')
  const { data: subscription } = useMySubscription()
  const { data: preference } = useTemplatePreference(relationshipId)
  const save = useUpsertTemplatePreference()
  const plan = getActivePlanType(subscription ?? null)
  const presetId = preference?.preset_id ?? DEFAULT_PRESET
  const isCustom = preference?.template_mode === 'custom'
  const [draft, setDraft] = useState<Partial<typeof DEFAULT_COLORS>>({})
  const colors = {
    from: draft.from ?? preference?.custom_color_from ?? DEFAULT_COLORS.from,
    via: draft.via ?? preference?.custom_color_via ?? DEFAULT_COLORS.via,
    to: draft.to ?? preference?.custom_color_to ?? DEFAULT_COLORS.to,
  }

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-[17px] font-semibold">{t('presets')}</h3>
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {TEMPLATE_PRESETS.map((preset) => {
            const isLocked = !canAccessTemplate(preset, plan)
            const isSelected = !isCustom && presetId === preset.id
            const Icon = isLocked ? Lock : isSelected ? Check : null
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isLocked || save.isPending}
                aria-pressed={isSelected}
                onClick={() => save.mutate({ relationshipId, templateMode: 'preset', presetId: preset.id })}
                className="group text-left text-[14px] font-medium text-soft transition focus-visible:outline-none enabled:hover:text-white disabled:cursor-not-allowed aria-pressed:text-white"
              >
                <span className={`grid aspect-[4/3] place-items-center rounded-[18px] bg-linear-to-br outline-2 outline-offset-2 outline-transparent group-focus-visible:outline-blush group-aria-pressed:outline-white ${preset.gradientClass} ${isLocked ? 'opacity-40' : ''}`}>
                  {Icon && <span className="grid size-8 place-items-center rounded-full bg-black/40 text-white"><Icon size={16} aria-hidden /></span>}
                </span>
                <span className="mt-2 block truncate">{preset.name}</span>
                {isLocked && <span className="block text-[13px] text-faint">{preset.minPlan === 'plus' ? 'Plus' : 'Pro'}</span>}
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h3 className="text-[17px] font-semibold">{t('custom')}</h3>
        {plan === 'free' ? (
          <>
            <p className="mt-1 text-[15px] leading-[1.5] text-soft">{t('customLocked')}</p>
            <ButtonLink href="/subscription/plan" variant="quiet" size="sm" className="mt-3">{t('seePlans')}</ButtonLink>
          </>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {stops.map((stop) => (
                <label key={stop} className="cursor-pointer text-[14px] text-soft">
                  <span className="relative block h-14 rounded-[18px] outline-2 outline-offset-2 outline-transparent has-[:focus-visible]:outline-blush" style={{ backgroundColor: colors[stop] }}>
                    <input type="color" value={colors[stop]} onChange={(event) => setDraft({ ...draft, [stop]: event.target.value })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                  </span>
                  <span className="mt-2 block">{t(stop)}</span>
                </label>
              ))}
            </div>
            <Button
              variant="quiet"
              size="sm"
              className="mt-4"
              disabled={save.isPending}
              onClick={() => save.mutate({
                relationshipId,
                templateMode: 'custom',
                presetId,
                customColorFrom: colors.from,
                customColorVia: colors.via,
                customColorTo: colors.to,
              })}
            >
              {t('applyCustom')}
            </Button>
          </>
        )}
      </section>
    </div>
  )
}
