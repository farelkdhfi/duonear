import { describe, expect, it } from 'vitest'
import { createGoalSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createGoalSchema>[0]
const schema = createGoalSchema(t)
const valid = { title: 'Trip', category: 'vacation' }
describe('Goal schema', () => {
  it('accepts valid minimal input', () => expect(schema.parse(valid)).toEqual(valid))
  it.each(['a', 'x'.repeat(101)])('rejects title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(false)
  })
  it.each(['x'.repeat(501)])('rejects description %j', value => {
    expect(schema.safeParse({ ...valid, description: value }).success).toBe(false)
  })
  it.each(['invalid'])('rejects category %j', value => {
    expect(schema.safeParse({ ...valid, category: value }).success).toBe(false)
  })
  it.each([0, -1, NaN])('rejects targetAmount %j', value => {
    expect(schema.safeParse({ ...valid, targetAmount: value }).success).toBe(false)
  })
  it.each(['ab', 'x'.repeat(100)])('accepts title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(true)
  })
  it.each(['x'.repeat(500)])('accepts description %j', value => {
    expect(schema.safeParse({ ...valid, description: value }).success).toBe(true)
  })
  it.each([1])('accepts targetAmount %j', value => {
    expect(schema.safeParse({ ...valid, targetAmount: value }).success).toBe(true)
  })
  it.each(['2027-01-01'])('accepts deadline %j', value => {
    expect(schema.safeParse({ ...valid, deadline: value }).success).toBe(true)
  })
})
