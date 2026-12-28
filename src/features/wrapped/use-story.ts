import { useLocale } from 'next-intl'
import { useGoalsWithSavingsSummary } from '@/features/savings/queries'
import { useCompletedMeetups, useMoodSummary, useScreenTimeForWrapped } from './queries'
import { getCurrentMilestoneLabel, getTotalDaysLdr, summarizeGoalsForWrapped, summarizeMeetupsForWrapped, summarizeScreenTimeForWrapped } from './utils'

const FIRST_MILESTONE = 100

/** Everything a Wrapped card can tell about the two of you. */
export function useStory(relationshipId: string, startedAt: string) {
  const locale = useLocale()
  const moods = useMoodSummary(relationshipId)
  const goals = useGoalsWithSavingsSummary(relationshipId)
  const meetups = useCompletedMeetups(relationshipId)
  const screenTime = useScreenTimeForWrapped(relationshipId)
  const queries = [moods, goals, meetups, screenTime]

  const days = getTotalDaysLdr(startedAt)
  const goalSummary = summarizeGoalsForWrapped(goals.data ?? [])
  const meetupSummary = summarizeMeetupsForWrapped(meetups.data ?? [])
  return {
    isLoading: queries.some((query) => query.isLoading),
    error: queries.find((query) => query.error)?.error,
    refetch: () => Promise.all(queries.map((query) => query.refetch())),
    story: {
      days,
      milestone: days >= FIRST_MILESTONE ? getCurrentMilestoneLabel(days, locale) : null,
      mood: moods.data?.length ? { ...moods.data[0], total: moods.data.reduce((sum, { count }) => sum + count, 0) } : null,
      meetups: meetupSummary.totalMeetups > 0 ? meetupSummary : null,
      goals: goalSummary.totalGoalsCount > 0 ? goalSummary : null,
      screenTime: summarizeScreenTimeForWrapped(screenTime.data ?? null),
    },
  }
}

export type Story = ReturnType<typeof useStory>['story']
