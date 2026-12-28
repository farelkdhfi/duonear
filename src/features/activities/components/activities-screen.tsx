'use client'

import { useFormatter, useTimeZone, useTranslations } from 'next-intl'
import { CalendarDays, CheckCircle2, HeartHandshake, NotebookPen, PiggyBank, Target, type LucideIcon } from 'lucide-react'
import hello from '@/assets/fluffy/pink-hello.webp'
import { Page } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { useSpace } from '@/features/relationship/space'
import { addDays, parseDateOnly, toDateKey, UTC, zonedNow } from '@/lib/date'
import { groupBy } from '@/lib/group-by'
import { useRupiah } from '@/lib/use-rupiah'
import { getActivityErrorKey } from '../errors'
import { useRelationshipActivities } from '../queries'
import type { Activity } from '../types'

/** By the first word of the type, such as "goal" in "goal_created". */
const icons: Record<string, LucideIcon> = {
  goal: Target,
  saving: PiggyBank,
  checkin: HeartHandshake,
  plan: CalendarDays,
  checklist: CheckCircle2,
  note: NotebookPen,
}

export function ActivitiesScreen() {
  const t = useTranslations('activities')
  const { relationship } = useSpace()
  const timeZone = useTimeZone()
  const dayTitle = useDayTitle(zonedNow(timeZone).dateKey)
  const { data, isLoading, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useRelationshipActivities(relationship.id)
  if (isLoading) return <PageLoader />

  const activities = data?.pages.flat() ?? []
  const days = groupBy(activities, (activity) => zonedNow(timeZone, new Date(activity.created_at)).dateKey)
  return (
    <Page title={t('page.title')} description={t('page.description')} width="narrow">
      {error ? <ErrorState title={t(`errors.${getActivityErrorKey(error)}`)} onRetry={refetch} />
        : activities.length === 0 ? <EmptyState stacked image={hello} title={t('feed.emptyTitle')} description={t('feed.emptyDescription')} />
        : (
          <div className="space-y-8">
            {[...days].map(([day, items]) => (
              <section key={day}>
                <h2 className="mb-3 px-1 text-[18px] font-semibold tracking-[-0.02em] first-letter:uppercase">{dayTitle(day)}</h2>
                <Card className="px-5 py-2 sm:px-6">
                  <ul className="divide-y divide-white/[0.07]">
                    {items.map((activity) => <ActivityRow key={activity.id} activity={activity} />)}
                  </ul>
                </Card>
              </section>
            ))}
            {hasNextPage && (
              <Button variant="quiet" className="mx-auto !flex" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {t(isFetchingNextPage ? 'feed.loadingMore' : 'feed.loadMore')}
              </Button>
            )}
          </div>
        )}
    </Page>
  )
}

function useDayTitle(todayKey: string) {
  const t = useTranslations('common.relative')
  const format = useFormatter()
  return (day: string) => {
    if (day === todayKey) return t('today')
    if (day === toDateKey(addDays(parseDateOnly(todayKey), -1))) return t('yesterday')
    return format.dateTime(parseDateOnly(day), { weekday: 'long', day: 'numeric', month: 'long', ...UTC })
  }
}

function ActivityRow({ activity }: { activity: Activity }) {
  const t = useTranslations('activities.types')
  const format = useFormatter()
  const { rupiah } = useRupiah()
  const { personOf } = useSpace()
  const actor = personOf(activity.actor.id)
  const { goal_title, plan_title, note_title, checklist_title, amount } = activity.metadata
  const text = (value: unknown) => (value == null ? '' : String(value))
  const Icon = icons[activity.type.split('_')[0]]
  return (
    <li className="flex items-start gap-3.5 py-4">
      <span className="relative shrink-0">
        <Avatar name={actor.name} url={actor.avatarUrl} tone={actor.tone} className="size-11" />
        <span aria-hidden className={`absolute -bottom-1 -right-1.5 grid size-6 place-items-center rounded-full text-ink ring-3 ring-surface ${actor.tone === 'blue' ? 'bg-mist' : 'bg-blush'}`}>
          <Icon size={13} />
        </span>
      </span>
      <p className="min-w-0 flex-1 break-words pt-0.5 text-[16px] leading-[1.45]">
        <span className="font-semibold">{actor.name}</span>{' '}
        {t(activity.type, {
          goal: text(goal_title),
          plan: text(plan_title),
          note: text(note_title),
          item: text(checklist_title),
          amount: amount == null ? '' : rupiah(Number(amount)),
        })}
      </p>
      <time dateTime={activity.created_at} className="shrink-0 pt-1 text-[14px] tabular-nums text-soft">
        {format.dateTime(new Date(activity.created_at), { hour: '2-digit', minute: '2-digit' })}
      </time>
    </li>
  )
}
