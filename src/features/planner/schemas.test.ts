import { describe, expect, it } from 'vitest'
import { createPlannerEventSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createPlannerEventSchema>[0]
const schema = createPlannerEventSchema(t)
const valid = { title: 'Trip', category: 'travel', eventDate: '2027-01-01', isAllDay: false }
describe('Planner schema', () => {
  it('accepts valid minimal input', () => expect(schema.parse(valid)).toEqual(valid))
  it.each(['a', 'x'.repeat(101)])('rejects title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(false)
  })
  it.each(['invalid'])('rejects category %j', value => {
    expect(schema.safeParse({ ...valid, category: value }).success).toBe(false)
  })
  it.each([''])('rejects eventDate %j', value => {
    expect(schema.safeParse({ ...valid, eventDate: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects description %j', value => {
    expect(schema.safeParse({ ...valid, description: value }).success).toBe(false)
  })
  it.each([null])('rejects isAllDay %j', value => {
    expect(schema.safeParse({ ...valid, isAllDay: value }).success).toBe(false)
  })
  it.each(['ab', 'x'.repeat(100)])('accepts title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts description %j', value => {
    expect(schema.safeParse({ ...valid, description: value }).success).toBe(true)
  })
  it('rejects end before start', () => expect(schema.safeParse({ ...valid, startTime: '12:00', endTime: '11:00' }).success).toBe(false))
  it('accepts end after start', () => expect(schema.safeParse({ ...valid, startTime: '12:00', endTime: '13:00' }).success).toBe(true))
  it('ignores time order for all-day events', () => expect(schema.safeParse({ ...valid, isAllDay: true, startTime: '12:00', endTime: '11:00' }).success).toBe(true))
  it('accepts a missing end time', () => expect(schema.safeParse({ ...valid, startTime: '12:00' }).success).toBe(true))
  it('rejects identical start and end times', () => {
    const result = schema.safeParse({
      ...valid,
      isAllDay: false,
      startTime: '12:00',
      endTime: '12:00',
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ['endTime'],
          }),
        ]),
      )
    }
  })
})
