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
describe('planner api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('getPlannerEvents: returns result and scopes request (1)', async () => {
    const db = mock({'planner_events.select':{data:[]}})
    expect(await api.getPlannerEvents('r')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'planner_events',op:'select',filters:[['eq','relationship_id','r'],['order','event_date',{ascending:true}],['order','start_time',{ascending:true}]]})
  })
  it('getPlannerEvents: propagates database error (1)', async () => {
    mock({'planner_events.select':{error:denied}})
    await expect(api.getPlannerEvents('r')).rejects.toMatchObject({key:'forbidden'})
  })
  it('createPlannerEvent: returns result and scopes request (2)', async () => {
    const db = mock({'planner_events.insert':{data:{id:'p'}}})
    expect(await api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:true,startTime:'10:00',endTime:'11:00'}})).toEqual({id:'p'})
    expect(db.calls[0]).toMatchObject({table:'planner_events',op:'insert',filters:[],payload:{relationship_id:'r',created_by:'u',title:'Trip',description:null,category:'travel',event_date:'2027-01-01',start_time:null,end_time:null,is_all_day:true}})
  })
  it('createPlannerEvent: propagates database error (2)', async () => {
    mock({'planner_events.insert':{error:denied}})
    await expect(api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:true,startTime:'10:00',endTime:'11:00'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('createPlannerEvent: rejects unauthenticated user (2)', async () => {
    const db = mock({},null)
    await expect(api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:true,startTime:'10:00',endTime:'11:00'}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('createPlannerEvent: returns result and scopes request (3)', async () => {
    const db = mock({'planner_events.insert':{data:{id:'p'}}})
    expect(await api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:false,startTime:'10:00',endTime:'11:00',description:'Plan'}})).toEqual({id:'p'})
    expect(db.calls[0]).toMatchObject({table:'planner_events',op:'insert',filters:[],payload:{relationship_id:'r',created_by:'u',title:'Trip',description:'Plan',category:'travel',event_date:'2027-01-01',start_time:'10:00',end_time:'11:00',is_all_day:false}})
  })
  it('createPlannerEvent: propagates database error (3)', async () => {
    mock({'planner_events.insert':{error:denied}})
    await expect(api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:false,startTime:'10:00',endTime:'11:00',description:'Plan'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('createPlannerEvent: rejects unauthenticated user (3)', async () => {
    const db = mock({},null)
    await expect(api.createPlannerEvent({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:false,startTime:'10:00',endTime:'11:00',description:'Plan'}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('deletePlannerEvent: returns result and scopes request (4)', async () => {
    const db = mock({'planner_events.delete':{data:null}})
    expect(await api.deletePlannerEvent('p')).toEqual(undefined)
    expect(db.calls[0]).toMatchObject({table:'planner_events',op:'delete',filters:[['eq','id','p']]})
  })
  it('deletePlannerEvent: propagates database error (4)', async () => {
    mock({'planner_events.delete':{error:denied}})
    await expect(api.deletePlannerEvent('p')).rejects.toMatchObject({key:'forbidden'})
  })

})
