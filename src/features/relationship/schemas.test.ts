import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRelationshipSchema, createJoinRelationshipSchema, getMinStartedAt, getMaxStartedAt } from './schemas'
const t = ((key: string)=>key) as Parameters<typeof createRelationshipSchema>[0]
describe('Relationship schemas',()=>{
  beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(new Date(2026,5,15,12))})
  it('uses local calendar bounds',()=>{
    expect(getMinStartedAt()).toBe('1926-06-15')
    expect(getMaxStartedAt()).toBe('2026-06-15')
  })
  it.each(['1926-06-15','2026-06-15','2024-02-29'])('accepts date %s',startedAt=>expect(createRelationshipSchema(t).safeParse({relationshipName:'Test',startedAt}).success).toBe(true))
  it.each(['','invalid','1926-06-14','2026-06-16'])('rejects date %s',startedAt=>expect(createRelationshipSchema(t).safeParse({relationshipName:'Test',startedAt}).success).toBe(false))
  it.each(['','   ','abc','x'.repeat(18)])('rejects name %s',relationshipName=>expect(createRelationshipSchema(t).safeParse({relationshipName,startedAt:'2024-01-01'}).success).toBe(false))
  it.each(['  Test  ','x'.repeat(17)])('accepts and trims name %s',relationshipName=>expect(createRelationshipSchema(t).parse({relationshipName,startedAt:'2024-01-01'}).relationshipName).toBe(relationshipName.trim()))
  it('trims invite code',()=>expect(createJoinRelationshipSchema(t).parse({inviteCode:' ABCD1234 '}).inviteCode).toBe('ABCD1234'))
  it.each(['','1234567','123456789'])('rejects wrong invite length %s',inviteCode=>expect(createJoinRelationshipSchema(t).safeParse({inviteCode}).success).toBe(false))
})
