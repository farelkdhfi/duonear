import { describe, expect, it } from 'vitest'
import { getEventStatus } from './status'

const event = (event_date: string, start_time: string | null = null, end_time: string | null = null) =>
  ({ event_date, start_time, end_time, is_all_day: !start_time })
// 19:30 on June 16 in Jakarta.
const now = new Date('2026-06-16T12:30:00Z')
const status = (...args: Parameters<typeof event>) => getEventStatus(event(...args), now, 'Asia/Jakarta')

describe('getEventStatus', () => {
  it('compares whole days first', () => {
    expect(status('2026-06-17')).toBe('upcoming')
    expect(status('2026-06-15')).toBe('done')
    expect(status('2026-06-16')).toBe('inProgress')
  })
  it('compares the time of plans today', () => {
    expect(status('2026-06-16', '20:00:00')).toBe('upcoming')
    expect(status('2026-06-16', '19:00:00')).toBe('inProgress')
    expect(status('2026-06-16', '18:00:00')).toBe('done')
    expect(status('2026-06-16', '18:00:00', '20:00:00')).toBe('inProgress')
  })
})
