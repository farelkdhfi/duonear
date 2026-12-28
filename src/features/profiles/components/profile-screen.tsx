'use client'

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Camera, Loader2 } from 'lucide-react'
import { Page } from '@/components/layout/page'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { DeleteRelationship } from '@/features/relationship/components/delete-relationship'
import { RelationshipForm } from '@/features/relationship/components/relationship-form'
import { useSpace } from '@/features/relationship/space'
import { TierIconCard } from '@/features/screen-time/components/tier-icon-card'
import { getProfileErrorKey } from '../errors'
import { useGetMyProfile, useUpdateMyAvatar, useUpdateMyProfile } from '../queries'

const MAX_FILE_SIZE_MB = 5
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const NAME_MAX_LENGTH = 50

export function ProfileScreen() {
  const t = useTranslations('profile.page')
  return (
    <Page title={t('title')} description={t('description')}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <YouCard />
          <RelationshipForm />
        </div>
        <div className="space-y-4">
          <TierIconCard />
          <DeleteRelationship />
        </div>
      </div>
    </Page>
  )
}

function YouCard() {
  const t = useTranslations('profile.form')
  const te = useTranslations('profile.errors')
  const { you, partner } = useSpace()
  const { data: profile } = useGetMyProfile()
  const updateProfile = useUpdateMyProfile()
  const updateAvatar = useUpdateMyAvatar()
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<'invalidType' | 'tooLarge' | null>(null)
  const savedName = profile?.display_name ?? ''
  const [draft, setDraft] = useState<string | null>(null)
  const name = draft ?? savedName
  const canSave = !!name.trim() && name.trim() !== savedName

  function save(event: FormEvent) {
    event.preventDefault()
    if (canSave) updateProfile.mutate({ display_name: name.trim() }, { onSuccess: () => setDraft(null) })
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // Lets somebody pick the same file again.
    if (!file) return
    const problem = !ACCEPTED_TYPES.includes(file.type) ? 'invalidType' : file.size > MAX_FILE_SIZE_MB * 1024 * 1024 ? 'tooLarge' : null
    setFileError(problem)
    if (!problem) updateAvatar.mutate(file)
  }

  return (
    <Card surface="blue" className="p-6 sm:p-8">
      <div className="flex items-center gap-5">
        <Avatar name={you.name} url={profile?.avatar_url} tone="blue" className="size-24 text-[36px]" />
        <div>
          <input ref={fileInput} type="file" accept={ACCEPTED_TYPES.join(',')} onChange={chooseFile} className="hidden" />
          <Button variant="quiet" size="sm" disabled={updateAvatar.isPending} onClick={() => fileInput.current?.click()}>
            {updateAvatar.isPending ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Camera size={16} aria-hidden />}
            {t(updateAvatar.isPending ? 'uploading' : 'changePhoto')}
          </Button>
          <p className="mt-2 text-[14px] text-soft">{t('photoHint', { max: MAX_FILE_SIZE_MB })}</p>
        </div>
      </div>
      {(fileError || updateAvatar.error) && (
        <div className="mt-4">
          <Notice tone="error">{fileError ? t(`avatarErrors.${fileError}`, { max: MAX_FILE_SIZE_MB }) : te(getProfileErrorKey(updateAvatar.error))}</Notice>
        </div>
      )}
      <form onSubmit={save} className="mt-6 space-y-4">
        <TextField
          id="display_name"
          label={t('displayName')}
          value={name}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('yourName')}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="name"
          hint={savedName ? undefined : t('nameHint', { name: partner.name })}
          error={updateProfile.error ? te(getProfileErrorKey(updateProfile.error)) : undefined}
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={!canSave || updateProfile.isPending}>{t(updateProfile.isPending ? 'saving' : 'save')}</Button>
          {updateProfile.isSuccess && draft === null && <p role="status" className="text-[15px] text-soft">{t('nameSaved')}</p>}
        </div>
      </form>
    </Card>
  )
}
