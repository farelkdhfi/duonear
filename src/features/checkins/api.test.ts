import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
import { createClient } from '@/lib/supabase/client'
import * as api from './api'
vi.mock('@/lib/supabase/client', () => ({ createClient: vi.fn() }))
const denied = {code:'42501',message:'denied'}
function mock(config: FakeSupabaseConfig = {}, user: {id:string} | null = {id:'u'}) {
  const db = createFakeSupabase(config,user)
  vi.mocked(createClient).mockReturnValue(db as unknown as ReturnType<typeof createClient>)
  return db
}
describe('checkins api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('getTodayCheckin: returns result and scopes request (1)', async () => {
    const db = mock({'daily_checkins.select':{data:[]}})
    expect(await api.getTodayCheckin('r','2027-01-01')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'daily_checkins',op:'select',filters:[['eq','relationship_id','r'],['eq','checkin_date','2027-01-01']]})
  })
  it('getTodayCheckin: propagates database error (1)', async () => {
    mock({'daily_checkins.select':{error:denied}})
    await expect(api.getTodayCheckin('r','2027-01-01')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getCheckinHistory: returns result and scopes request (2)', async () => {
    const db = mock({'daily_checkins.select':{data:[]}})
    expect(await api.getCheckinHistory('r')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'daily_checkins',op:'select',filters:[['eq','relationship_id','r'],['order','checkin_date',{ascending:false}],['limit',30]]})
  })
  it('getCheckinHistory: propagates database error (2)', async () => {
    mock({'daily_checkins.select':{error:denied}})
    await expect(api.getCheckinHistory('r')).rejects.toMatchObject({key:'forbidden'})
  })
  it('upsertCheckin: returns result and scopes request (3)', async () => {
    const db = mock({'daily_checkins.upsert':{data:{id:'c'}}})
    expect(await api.upsertCheckin({relationshipId:'r',date:'2027-01-01',values:{mood:'happy',energy:5,stress:2}})).toEqual({id:'c'})
    expect(db.calls[0]).toMatchObject({table:'daily_checkins',op:'upsert',filters:[],payload:{relationship_id:'r',user_id:'u',checkin_date:'2027-01-01',mood:'happy',energy:5,stress:2,liked_today:null,disliked_today:null,needs_from_partner:null,note:null}})
  })
  it('upsertCheckin: propagates database error (3)', async () => {
    mock({'daily_checkins.upsert':{error:denied}})
    await expect(api.upsertCheckin({relationshipId:'r',date:'2027-01-01',values:{mood:'happy',energy:5,stress:2}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('upsertCheckin: rejects unauthenticated user (3)', async () => {
    const db = mock({},null)
    await expect(api.upsertCheckin({relationshipId:'r',date:'2027-01-01',values:{mood:'happy',energy:5,stress:2}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('getCheckinHistoryEntries: returns result and scopes request (4)', async () => {
    const db = mock({'daily_checkin_history.select':{data:[]}})
    expect(await api.getCheckinHistoryEntries('c')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'daily_checkin_history',op:'select',filters:[['eq','checkin_id','c'],['order','changed_at',{ascending:true}]]})
  })
  it('getCheckinHistoryEntries: propagates database error (4)', async () => {
    mock({'daily_checkin_history.select':{error:denied}})
    await expect(api.getCheckinHistoryEntries('c')).rejects.toMatchObject({key:'forbidden'})
  })
  it('returns daily edit count from the scoped RPC', async () => {
    const db = mock({'rpc.get_checkin_edit_count_today':{data:2}})
    expect(await api.getCheckinEditCountToday('r','2027-01-01')).toBe(2)
    expect(db.rpcCalls).toEqual([{name:'get_checkin_edit_count_today',args:{p_relationship_id:'r',p_date:'2027-01-01'}}])
  })
  it('propagates edit count RPC errors', async () => {
    mock({'rpc.get_checkin_edit_count_today':{error:denied}})
    await expect(api.getCheckinEditCountToday('r','2027-01-01')).rejects.toMatchObject({key:'forbidden'})
  })
})
