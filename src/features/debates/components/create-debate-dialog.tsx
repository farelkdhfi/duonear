'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { useSpace } from '@/features/relationship/space'
import { getDebateErrorKey, getDebateErrorParams } from '../errors'
import { useCreateDebate } from '../queries'
import type { AiPersona } from '../types'
import { MediatorImage } from '@/components/fluffy/mediator-image'

const personas: AiPersona[] = ['lembut', 'formal', 'kasar', 'lebay']

/** The topic and the mediator, on one screen. */
export function CreateDebateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('debates')
  const router = useRouter()
  const { relationship } = useSpace()
  const [title, setTitle] = useState('')
  const [aiPersona, setAiPersona] = useState<AiPersona>('lembut')
  const { mutate, isPending, isSuccess, error } = useCreateDebate(relationship.id)
  const isBusy = isPending || isSuccess // Stays busy until the room opens.
  return (
    <Dialog
      open={open}
      onClose={() => !isBusy && onClose()}
      title={t('create.title')}
      onSubmit={(event) => {
        event.preventDefault()
        if (!title.trim() || isBusy) return
        mutate({ relationshipId: relationship.id, title: title.trim(), aiPersona }, { onSuccess: (debate) => router.push(`/debates/${debate.id}`) })
      }}
      footer={<Button type="submit" disabled={!title.trim() || isBusy} aria-busy={isBusy}>{t(isBusy ? 'create.creating' : 'create.start')}</Button>}
    >
      <div className="space-y-6">
        <TextField id="debate-title" label={t('create.topic')} placeholder={t('create.placeholder')} value={title} onChange={(event) => setTitle(event.target.value)} autoComplete="off" autoFocus />
        <fieldset>
          <legend className="mb-2 text-[14px] font-medium text-[#c4bfc8]">{t('create.mediator')}</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {personas.map((persona) => (
              <label key={persona} className="group relative flex cursor-pointer flex-col items-center gap-2 rounded-[28px] bg-white/[0.05] px-3 pb-4 pt-4 text-center outline-2 -outline-offset-2 outline-transparent transition duration-200 hover:bg-white/[0.09] has-checked:bg-surface-cream has-checked:outline-cream has-focus-visible:outline-blush sm:flex-row sm:gap-4 sm:px-4 sm:pt-4 sm:text-left">
                <input type="radio" name="persona" value={persona} checked={aiPersona === persona} onChange={() => setAiPersona(persona)} className="sr-only" />
                <MediatorImage look={persona} className="w-20 transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-6 motion-safe:group-has-checked:scale-110" />
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold">{t(`personas.${persona}.label`)}</span>
                  <span className="block text-[14px] leading-snug text-soft">{t(`personas.${persona}.description`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <Notice tone="error">{t(`errors.${getDebateErrorKey(error)}`, getDebateErrorParams(error))}</Notice>}
      </div>
    </Dialog>
  )
}
