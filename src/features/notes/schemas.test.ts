import { describe, expect, it } from 'vitest'
import { createNoteSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createNoteSchema>[0]
const schema = createNoteSchema(t)
const valid = { title: 'Trip' }
describe('Note schema', () => {
  it('accepts valid minimal input', () => expect(schema.parse(valid)).toEqual(valid))
  it.each(['', 'x'.repeat(201)])('rejects title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(false)
  })
  it.each(['x'.repeat(5001)])('rejects content %j', value => {
    expect(schema.safeParse({ ...valid, content: value }).success).toBe(false)
  })
  it.each(['x'.repeat(51)])('rejects category %j', value => {
    expect(schema.safeParse({ ...valid, category: value }).success).toBe(false)
  })
  it.each([[['']]])('rejects checklistItems %j', value => {
    expect(schema.safeParse({ ...valid, checklistItems: value }).success).toBe(false)
  })
  it.each(['a', 'x'.repeat(200)])('accepts title %j', value => {
    expect(schema.safeParse({ ...valid, title: value }).success).toBe(true)
  })
  it.each(['x'.repeat(5000)])('accepts content %j', value => {
    expect(schema.safeParse({ ...valid, content: value }).success).toBe(true)
  })
  it.each(['x'.repeat(50)])('accepts category %j', value => {
    expect(schema.safeParse({ ...valid, category: value }).success).toBe(true)
  })
  it.each([[['Pack', 'Book']], [[]]])('accepts checklistItems %j', value => {
    expect(schema.safeParse({ ...valid, checklistItems: value }).success).toBe(true)
  })
})
