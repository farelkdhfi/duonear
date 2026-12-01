import { describe, expect, it } from 'vitest'
import { UTC, parseDateOnly, toDateKey, addDays, startOfWeek, wallClock, calendarDate, zonedNow, isSameZonedDay } from './date'
describe('Date helpers',()=>{
  it('exports UTC formatting option',()=>expect(UTC).toEqual({timeZone:'UTC'}))
  it.each(['2024-02-29','2024-02-29T23:00:00-05:00'])('parses calendar part of %s',value=>expect(parseDateOnly(value).toISOString()).toBe('2024-02-29T00:00:00.000Z'))
  it('formats padded UTC date',()=>expect(toDateKey(new Date('2024-01-02T23:00:00Z'))).toBe('2024-01-02'))
  it('adds days across leap month without mutating input',()=>{const date=parseDateOnly('2024-02-28');expect(toDateKey(addDays(date,2))).toBe('2024-03-01');expect(toDateKey(date)).toBe('2024-02-28')})
  it('subtracts across year',()=>expect(toDateKey(addDays(parseDateOnly('2025-01-01'),-1))).toBe('2024-12-31'))
  it.each(['2024-01-01','2024-01-03','2024-01-07'])('starts week on Monday for %s',value=>expect(toDateKey(startOfWeek(parseDateOnly(value)))).toBe('2024-01-01'))
  it('creates reference wall clock',()=>expect(wallClock(9,30).toISOString()).toBe('2000-01-01T09:30:00.000Z'))
  it('defaults minutes to zero',()=>expect(wallClock(9).getUTCMinutes()).toBe(0))
  it('creates calendar date with zero-based month',()=>expect(calendarDate(2024,1,29).toISOString()).toBe('2024-02-29T00:00:00.000Z'))
  it('handles Jakarta midnight rollover',()=>expect(zonedNow('Asia/Jakarta',new Date('2026-06-15T17:00:00Z'))).toEqual({dateKey:'2026-06-16',minutes:0}))
  it('handles western timezone',()=>expect(zonedNow('America/New_York',new Date('2026-06-15T02:30:00Z'))).toEqual({dateKey:'2026-06-14',minutes:1350}))
  it('handles DST transition',()=>expect(zonedNow('America/New_York',new Date('2026-03-08T07:30:00Z'))).toEqual({dateKey:'2026-03-08',minutes:210}))
  it('compares days in supplied timezone',()=>{expect(isSameZonedDay('2026-06-15T16:59:00Z','2026-06-15T17:00:00Z','Asia/Jakarta')).toBe(false);expect(isSameZonedDay('2026-06-15T17:00:00Z','2026-06-16T01:00:00Z','Asia/Jakarta')).toBe(true)})
})
