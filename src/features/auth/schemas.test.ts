import { describe, expect, it } from 'vitest'
import { createLoginSchema, createRegisterSchema } from './schemas'
const t = ((key: string) => key) as Parameters<typeof createLoginSchema>[0]
const login = { email: 'user@example.test', password: 'secret123' }
const registration = { ...login, username: 'user_123', displayName: 'Test User', confirmPassword: login.password }
describe('Auth schemas', () => {
  it('accepts valid login', () => expect(createLoginSchema(t).parse(login)).toEqual(login))
  it.each(['', 'bad', 'a@'])('rejects invalid email %s', email => expect(createLoginSchema(t).safeParse({...login,email}).success).toBe(false))
  it.each(['', '12345'])('rejects short login password %s', password => expect(createLoginSchema(t).safeParse({...login,password}).success).toBe(false))
  it('accepts valid registration', () => expect(createRegisterSchema(t).parse(registration)).toEqual(registration))
  it.each(['abc', 'x'.repeat(30), 'A_1'])('accepts username boundary %s', username => expect(createRegisterSchema(t).safeParse({...registration,username}).success).toBe(true))
  it.each(['ab','x'.repeat(31),'a b','a-b','a.b'])('rejects username %s', username => expect(createRegisterSchema(t).safeParse({...registration,username}).success).toBe(false))
  it.each(['a','x'.repeat(51)])('rejects display name %s', displayName => expect(createRegisterSchema(t).safeParse({...registration,displayName}).success).toBe(false))
  it('rejects short registration password', () => expect(createRegisterSchema(t).safeParse({...registration,password:'1234567',confirmPassword:'1234567'}).success).toBe(false))
  it('reports mismatch on confirmPassword', () => {
    const result = createRegisterSchema(t).safeParse({...registration,confirmPassword:'other123'})
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues).toEqual(expect.arrayContaining([expect.objectContaining({path:['confirmPassword'],message:'passwordMismatch'})]))
  })
})
