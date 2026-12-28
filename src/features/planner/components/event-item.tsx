'use client'

import { useState } from 'react'
import { useTimeZone, useTranslations } from 'next-intl'
import { Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Tag } from '@/components/ui/tag'
import { useSpace } from '@/features/relationship/space'
import { getPlannerErrorKey } from '../errors'
import { useDeletePlannerEvent } from '../queries'
import { getEventStatus } from '../status'
import type { PlannerEvent } from '../types'
import { useEventText } from '../use-event-text'

export function EventItem({ event, now }: { event: PlannerEvent; now: Date }) {
  const t = useTranslations('planner.card')
  const tc = useTranslations('planner.categories')
  const te = useTranslations('planner.errors')
  const { personOf } = useSpace()
  const { timeOf } = useEventText(event.event_date)
  const [isDeleting, setIsDeleting] = useState(false)
  const remove = useDeletePlannerEvent()
  const status = getEventStatus(event, now, useTimeZone())
  const author = personOf(event.created_by)
  return (
    <li>
      <Card surface={author.tone} className={`!rounded-[28px] p-5 ${status === 'done' ? 'opacity-70' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-medium text-soft">{timeOf(event)}</p>
            <h3 className="mt-0.5 break-words text-[20px] font-semibold leading-snug tracking-[-0.02em]">{event.title}</h3>
          </div>
          <Button variant="quiet" size="icon" aria-label={t('delete', { title: event.title })} onClick={() => setIsDeleting(true)}>
            <Trash2 size={17} aria-hidden />
          </Button>
        </div>
        {event.description && <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-[1.55] text-soft">{event.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Avatar name={author.name} url={author.avatarUrl} tone={author.tone} className="size-7 text-[13px]" />
          <Tag>{tc(event.category)}</Tag>
          {status !== 'upcoming' && <Tag tone={status === 'inProgress' ? author.tone : 'plain'}>{t(`status.${status}`)}</Tag>}
        </div>
      </Card>
      <ConfirmDialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => remove.mutate(event.id)}
        title={t('deleteTitle')}
        description={t('deleteWarning', { title: event.title })}
        confirmLabel={t(remove.isPending ? 'deleting' : 'confirmYes')}
        isPending={remove.isPending}
        error={remove.error ? te(getPlannerErrorKey(remove.error)) : undefined}
      />
    </li>
  )
}
