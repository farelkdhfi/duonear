import { describe, expect, it } from 'vitest'
import { createDailyCheckinSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createDailyCheckinSchema>[0]
const schema = createDailyCheckinSchema(t)
const valid = { mood: 'happy', energy: 5, stress: 5 }
describe('Checkin schema', () => {
  it('accepts valid minimal input', () => expect(schema.parse(valid)).toEqual(valid))
  it.each(['invalid'])('rejects mood %j', value => {
    expect(schema.safeParse({ ...valid, mood: value }).success).toBe(false)
  })
  it.each([0, 11, 1.5])('rejects energy %j', value => {
    expect(schema.safeParse({ ...valid, energy: value }).success).toBe(false)
  })
  it.each([0, 11, 1.5])('rejects stress %j', value => {
    expect(schema.safeParse({ ...valid, stress: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects likedToday %j', value => {
    expect(schema.safeParse({ ...valid, likedToday: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects dislikedToday %j', value => {
    expect(schema.safeParse({ ...valid, dislikedToday: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects needsFromPartner %j', value => {
    expect(schema.safeParse({ ...valid, needsFromPartner: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects note %j', value => {
    expect(schema.safeParse({ ...valid, note: value }).success).toBe(false)
  })
  it.each(['neutral', 'sad', 'tired', 'stressed'])('accepts mood %j', value => {
    expect(schema.safeParse({ ...valid, mood: value }).success).toBe(true)
  })
  it.each([1, 10])('accepts energy %j', value => {
    expect(schema.safeParse({ ...valid, energy: value }).success).toBe(true)
  })
  it.each([1, 10])('accepts stress %j', value => {
    expect(schema.safeParse({ ...valid, stress: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts likedToday %j', value => {
    expect(schema.safeParse({ ...valid, likedToday: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts dislikedToday %j', value => {
    expect(schema.safeParse({ ...valid, dislikedToday: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts needsFromPartner %j', value => {
    expect(schema.safeParse({ ...valid, needsFromPartner: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts note %j', value => {
    expect(schema.safeParse({ ...valid, note: value }).success).toBe(true)
  })
})
