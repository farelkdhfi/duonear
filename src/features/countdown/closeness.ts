import type { MeetupCountdown } from './types'

/** From 1 on the day a countdown was made down to 0 on the day itself. */
export function getDistance({ created_at, meetup_date }: Pick<MeetupCountdown, 'created_at' | 'meetup_date'>, now: number) {
  const start = new Date(created_at).getTime()
  const end = new Date(meetup_date).getTime()
  if (now >= end || end <= start) return 0
  return Math.min(1, Math.max(0, (end - now) / (end - start)))
}
