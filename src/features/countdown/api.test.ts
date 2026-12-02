import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
import * as api from './api'
const db = vi.hoisted(() => ({rpc:vi.fn(),from:vi.fn(),auth:{getUser:vi.fn()}}))
vi.mock('@/lib/supabase/client', () => ({createClient: () => db}))
const denied = {code:'42501',message:'denied'}
beforeEach(() => vi.resetAllMocks())
function mock(config: FakeSupabaseConfig, user: {id:string}|null = {id:'u'}) {
  const fake = createFakeSupabase(config,user)
  db.from.mockImplementation(fake.from)
  db.auth.getUser.mockImplementation(fake.auth.getUser)
  return fake
}
const input = {relationship_id:'r',title:'Meet',meetup_date:'2027-01-01T00:00:00Z'}
describe('countdown API', () => {
  it('getCountdowns scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.select':{data:[{id:'c'}]}})
    expect(await api.getCountdowns('r')).toEqual([{id:'c'}])
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'select',filters:[['eq','relationship_id','r'],['order','meetup_date',{ascending:true}]]})
  })
  it('getCountdowns propagates database error', async () => {
    mock({'meetup_countdowns.select':{error:denied}})
    await expect(api.getCountdowns('r')).rejects.toEqual(denied)
  })
  it('getCountdownById scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.select':{data:{id:'c'},count:2}})
    expect(await api.getCountdownById('c')).toEqual({id:'c'})
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'select',filters:[['eq','id','c']]})
  })
  it('getCountdownById propagates database error', async () => {
    mock({'meetup_countdowns.select':{error:denied}})
    await expect(api.getCountdownById('c')).rejects.toEqual(denied)
  })
  it('createCountdown scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.insert':{data:{id:'c'},count:2}})
    expect(await api.createCountdown(input)).toEqual({id:'c'})
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'insert',payload:{...input,created_by:'u'}})
  })
  it('createCountdown propagates database error', async () => {
    mock({'meetup_countdowns.insert':{error:denied}})
    await expect(api.createCountdown(input)).rejects.toEqual(denied)
  })
  it('updateCountdown scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.update':{data:{id:'c'},count:2}})
    expect(await api.updateCountdown({id:'c',title:'Changed'})).toEqual({id:'c'})
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'update',payload:{title:'Changed'},filters:[['eq','id','c']]})
  })
  it('updateCountdown propagates database error', async () => {
    mock({'meetup_countdowns.update':{error:denied}})
    await expect(api.updateCountdown({id:'c',title:'Changed'})).rejects.toEqual(denied)
  })
  it('deleteCountdown scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.delete':{data:{id:'c'},count:2}})
    expect(await api.deleteCountdown('c')).toEqual(undefined)
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'delete',filters:[['eq','id','c']]})
  })
  it('deleteCountdown propagates database error', async () => {
    mock({'meetup_countdowns.delete':{error:denied}})
    await expect(api.deleteCountdown('c')).rejects.toEqual(denied)
  })
  it('markCountdownCompleted scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.update':{data:{id:'c'},count:2}})
    expect(await api.markCountdownCompleted('c')).toEqual({id:'c'})
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'update',payload:{is_completed:true,completed_at:expect.any(String)},filters:[['eq','id','c']]})
  })
  it('markCountdownCompleted propagates database error', async () => {
    mock({'meetup_countdowns.update':{error:denied}})
    await expect(api.markCountdownCompleted('c')).rejects.toEqual(denied)
  })
  it('getActiveCountdownsCount scopes its database request', async () => {
    const fake = mock({'meetup_countdowns.select':{data:{id:'c'},count:2}})
    expect(await api.getActiveCountdownsCount('r')).toEqual(2)
    expect(fake.calls[0]).toMatchObject({table:'meetup_countdowns',op:'select',filters:[['eq','relationship_id','r'],['eq','is_completed',false]]})
  })
  it('getActiveCountdownsCount propagates database error', async () => {
    mock({'meetup_countdowns.select':{error:denied}})
    await expect(api.getActiveCountdownsCount('r')).rejects.toEqual(denied)
  })
  it('rejects unauthenticated creation before inserting', async () => {
    const fake = mock({},null)
    await expect(api.createCountdown(input)).rejects.toThrow('User not authenticated')
    expect(fake.calls).toHaveLength(0)
  })
  it('returns zero when count is absent', async () => {
    mock({'meetup_countdowns.select':{count:null}})
    expect(await api.getActiveCountdownsCount('r')).toBe(0)
  })
})
