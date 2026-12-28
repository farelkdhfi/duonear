'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import duo from '@/assets/fluffy/duo.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Toggle } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { Tag } from '@/components/ui/tag'
import { useSpace } from '@/features/relationship/space'
import { TierIconCard } from '@/features/screen-time/components/tier-icon-card'
import { PictureButtons, ScaledCard, useCardPicture } from '@/features/share-template/components/card-picture'
import { UpgradeDialog } from '@/features/subscription/components/upgrade-dialog'
import { useMySubscription } from '@/features/subscription/queries'
import { getActivePlanType } from '@/features/subscription/utils'
import { useUpsertWrappedPreference, useWrappedPreference } from '../queries'
import { canAccessWrappedTemplate, WRAPPED_TEMPLATES } from '../template-registry'
import { DEFAULT_COLORS } from '../themes'
import type { WrappedPlanAccess, WrappedPreference, WrappedTemplateInfo } from '../types'
import { useStory, type Story } from '../use-story'
import { CARD, storyParts, WrappedCard, type CardChoices } from './wrapped-card'

export function WrappedScreen() {
  const t = useTranslations('wrapped')
  const { relationship } = useSpace()
  if (relationship.started_at) return <Wrapped name={relationship.name} startedAt={relationship.started_at} />
  return (
    <Page title={t('title')} description={t('description')}>
      <EmptyState stacked image={duo} title={t('noDate.title')} description={t('noDate.description')} action={<ButtonLink href="/profile">{t('noDate.action')}</ButtonLink>} />
    </Page>
  )
}

function Wrapped({ name, startedAt }: { name: string; startedAt: string }) {
  const t = useTranslations('wrapped')
  const { relationship } = useSpace()
  const { story, isLoading, error, refetch } = useStory(relationship.id, startedAt)
  const preference = useWrappedPreference(relationship.id)
  const { data: subscription } = useMySubscription()
  if (isLoading || preference.isLoading) return <PageLoader />
  return (
    <Page title={t('title')} description={t('description')}>
      {error || preference.error
        ? <ErrorState title={t('errors.load')} onRetry={() => Promise.all([refetch(), preference.refetch()])} />
        : <Studio name={name} story={story} saved={preference.data ?? null} plan={getActivePlanType(subscription ?? null)} />}
    </Page>
  )
}

const choicesFrom = (saved: WrappedPreference | null): Required<CardChoices> => ({
  templateId: saved?.template_id ?? 'soft',
  parts: {
    mood: saved?.show_mood ?? true,
    screenTime: saved?.show_screen_time ?? true,
    meetups: saved?.show_meetup ?? true,
    goals: saved?.show_goals ?? true,
  },
  colors: {
    primary: saved?.custom_color_primary ?? DEFAULT_COLORS.primary,
    secondary: saved?.custom_color_secondary ?? DEFAULT_COLORS.secondary,
  },
})

/** The card on one side, everything you can change on the other. */
function Studio({ name, story, saved, plan }: { name: string; story: Story; saved: WrappedPreference | null; plan: WrappedPlanAccess }) {
  const t = useTranslations('wrapped')
  const ts = useTranslations('common.share')
  const { relationship } = useSpace()
  const save = useUpsertWrappedPreference()
  // Every change shows on the card at once and is saved in the background.
  const [choices, setChoices] = useState(() => choicesFrom(saved))
  const [isLocked, setIsLocked] = useState(false)
  const picture = useCardPicture({ ...CARD, fileName: 'duonear-wrapped', title: t('title'), text: t('shareText') })
  const { templateId, parts, colors } = choices
  const canColor = plan !== 'free'

  const keep = (next: typeof choices) => {
    setChoices(next)
    const isColored = canColor && next.templateId === 'bold'
    save.mutate({
      relationshipId: relationship.id,
      templateId: next.templateId,
      showMood: next.parts.mood,
      showMeetup: next.parts.meetups,
      showGoals: next.parts.goals,
      showScreenTime: next.parts.screenTime,
      customColorPrimary: isColored ? next.colors.primary : null,
      customColorSecondary: isColored ? next.colors.secondary : null,
    })
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)] xl:gap-12">
      <div className="lg:sticky lg:top-9">
        <ScaledCard {...CARD} cardRef={picture.cardRef} className="mx-auto rounded-[32px] max-lg:!max-w-[320px]">
          <WrappedCard name={name} story={story} {...choices} />
        </ScaledCard>
        <div className="mt-5 flex flex-wrap justify-center gap-2"><PictureButtons picture={picture} /></div>
        {picture.status === 'failed' && <div className="mt-4"><Notice tone="error">{ts('failed')}</Notice></div>}
      </div>

      <div className="min-w-0 space-y-9">
        {save.error && <Notice tone="error">{t('errors.save')}</Notice>}
        <section>
          <h2 className="mb-4 text-[20px] font-semibold tracking-[-0.02em]">{t('templates.title')}</h2>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {WRAPPED_TEMPLATES.map((template) => (
              <TemplateButton
                key={template.id}
                template={template}
                isSelected={template.id === templateId}
                isLocked={!canAccessWrappedTemplate(template, plan)}
                onSelect={() => keep({ ...choices, templateId: template.id })}
                onLocked={() => setIsLocked(true)}
              >
                <WrappedCard name={name} story={story} {...choices} templateId={template.id} />
              </TemplateButton>
            ))}
          </div>
        </section>

        {templateId === 'bold' && (
          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('colors.title')}</h2>
            {canColor ? (
              <div className="mt-4 flex flex-wrap items-end gap-3">
                {(['primary', 'secondary'] as const).map((key) => (
                  <label key={key} className="cursor-pointer text-[14px] text-soft">
                    <span className="relative block h-14 w-28 rounded-[18px] outline-2 outline-offset-2 outline-transparent has-focus-visible:outline-blush" style={{ backgroundColor: colors[key] }}>
                      <input type="color" value={colors[key]} onChange={(event) => setChoices({ ...choices, colors: { ...colors, [key]: event.target.value } })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                    </span>
                    <span className="mt-2 block">{t(`colors.${key}`)}</span>
                  </label>
                ))}
                <Button variant="quiet" className="mb-7" disabled={save.isPending} onClick={() => keep(choices)}>{t('colors.save')}</Button>
              </div>
            ) : (
              <>
                <p className="mt-1 text-[15px] leading-[1.5] text-soft">{t('colors.locked')}</p>
                <ButtonLink href="/subscription/plan" variant="quiet" size="sm" className="mt-3">{t('seePlans')}</ButtonLink>
              </>
            )}
          </section>
        )}

        <section>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('parts.title')}</h2>
          <p className="mb-4 mt-1 text-[15px] leading-[1.5] text-soft">{t(templateId === 'minimal' ? 'parts.single' : 'parts.description')}</p>
          <Card className="grid gap-2 p-3 sm:grid-cols-2">
            {storyParts.map((part) => (
              <Toggle key={part} label={t(`parts.${part}`)} hint={story[part] ? undefined : t('parts.empty')} checked={parts[part]} onChange={(event) => keep({ ...choices, parts: { ...parts, [part]: event.target.checked } })} />
            ))}
          </Card>
        </section>

        {parts.screenTime && story.screenTime && <TierIconCard />}
      </div>
      <UpgradeDialog open={isLocked} onClose={() => setIsLocked(false)} title={t('locked.title')} description={t('locked.description')} />
    </div>
  )
}

/** A small version of your own card, so you see what you choose. */
function TemplateButton({ template, isSelected, isLocked, onSelect, onLocked, children }: {
  template: WrappedTemplateInfo
  isSelected: boolean
  isLocked: boolean
  onSelect: () => void
  onLocked: () => void
  children: React.ReactNode
}) {
  return (
    <button type="button" aria-pressed={isSelected} onClick={isLocked ? onLocked : onSelect} className="group min-w-0 self-start text-left text-soft transition hover:text-white focus-visible:outline-none aria-pressed:text-white">
      <span aria-hidden className="relative block rounded-[22px] outline-2 outline-offset-3 outline-transparent transition duration-200 group-hover:-translate-y-1 group-focus-visible:outline-blush group-aria-pressed:outline-white">
        <ScaledCard {...CARD} className={`rounded-[22px] ${isLocked ? 'opacity-45' : ''}`}>{children}</ScaledCard>
        {isLocked && <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/60 text-white"><Lock size={15} /></span>}
      </span>
      <span className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-medium">
        {template.name}
        {template.minPlan !== 'free' && <Tag>{template.minPlan === 'plus' ? 'Plus' : 'Pro'}</Tag>}
      </span>
    </button>
  )
}
