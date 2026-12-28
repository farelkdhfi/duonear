import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  getCheckinEditCountToday,
  getCheckinHistory,
  getCheckinHistoryEntries,
  getCheckinsBetween,
  getTodayCheckin,
  upsertCheckin,
} from './api'
import { getPartnerName } from '../relationship/api'
import { addDays, calendarDate, parseDateOnly, toDateKey } from '@/lib/date'

const startOfNextMonth = (month: string) => {
  const date = parseDateOnly(month)
  return calendarDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)
}

export const checkinKeys = {
  all: ['checkins'] as const,

  today: (
    relationshipId: string,
    date: string,
  ) =>
    [
      ...checkinKeys.all,
      'today',
      relationshipId,
      date,
    ] as const,

  history: (
    relationshipId: string,
  ) =>
    [
      ...checkinKeys.all,
      'history',
      relationshipId,
    ] as const,
}

export function useTodayCheckin(
  relationshipId: string,
  date: string,
) {
  return useQuery({
    queryKey:
      checkinKeys.today(
        relationshipId,
        date,
      ),

    queryFn: () =>
      getTodayCheckin(
        relationshipId,
        date,
      ),

    enabled:
      Boolean(
        relationshipId &&
          date,
      ),
  })
}

export function useCheckinHistory(
  relationshipId: string,
) {
  return useQuery({
    queryKey:
      checkinKeys.history(
        relationshipId,
      ),

    queryFn: () =>
      getCheckinHistory(
        relationshipId,
      ),

    enabled:
      Boolean(relationshipId),
  })
}

/** The check-ins of one month, given as YYYY-MM-01. */
export function useCheckinMonth(relationshipId: string, month: string) {
  return useQuery({
    queryKey: [...checkinKeys.history(relationshipId), month],
    queryFn: () => getCheckinsBetween(relationshipId, month, toDateKey(addDays(startOfNextMonth(month), -1))),
  })
}

export function useUpsertCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: upsertCheckin,

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: checkinKeys.today(
          variables.relationshipId,
          variables.date,
        ),
      })

      queryClient.invalidateQueries({
        queryKey: checkinKeys.history(
          variables.relationshipId,
        ),
      })

      queryClient.invalidateQueries({
        queryKey: [...checkinKeys.all, 'edit-count', variables.relationshipId, variables.date],
      })
    },
  })
}

export function useGetPartnerName () {
  return useQuery({
    queryKey: ['partner'],
    queryFn: getPartnerName
  })
}

export function useCheckinEditCountToday(
  relationshipId: string,
  date: string,
) {
  return useQuery({
    queryKey: [...checkinKeys.all, 'edit-count', relationshipId, date],
    queryFn: () => getCheckinEditCountToday(relationshipId, date),
    enabled: Boolean(relationshipId && date),
  })
}

export function useCheckinHistoryEntries(checkinId: string | undefined) {
  return useQuery({
    queryKey: [...checkinKeys.all, 'history-entries', checkinId],
    queryFn: () => getCheckinHistoryEntries(checkinId as string),
    enabled: Boolean(checkinId),
  })
}