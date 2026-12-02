import { describe, expect, it } from 'vitest'
import { createSavingSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createSavingSchema>[0]
const schema = createSavingSchema(t)
const valid = { amount: 1000 }
describe('Saving schema', () => {
  it('accepts valid minimal input', () => expect(schema.parse(valid)).toEqual(valid))
  it.each([0, -1, NaN, Infinity, '1000'])('rejects amount %j', value => {
    expect(schema.safeParse({ ...valid, amount: value }).success).toBe(false)
  })
  it.each(['x'.repeat(201)])('rejects note %j', value => {
    expect(schema.safeParse({ ...valid, note: value }).success).toBe(false)
  })
  it.each([1, 0.5])('accepts amount %j', value => {
    expect(schema.safeParse({ ...valid, amount: value }).success).toBe(true)
  })
  it.each(['x'.repeat(200)])('accepts note %j', value => {
    expect(schema.safeParse({ ...valid, note: value }).success).toBe(true)
  })
})
