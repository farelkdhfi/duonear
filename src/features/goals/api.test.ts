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
describe('goals api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('getGoals: returns result and scopes request (1)', async () => {
    const db = mock({'goals.select':{data:[{id:'g'}]}})
    expect(await api.getGoals('r')).toEqual([{id:'g'}])
    expect(db.calls[0]).toMatchObject({table:'goals',op:'select',filters:[['eq','relationship_id','r'],['order','created_at',{ascending:false}]]})
  })
  it('getGoals: propagates database error (1)', async () => {
    mock({'goals.select':{error:denied}})
    await expect(api.getGoals('r')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getGoal: returns result and scopes request (2)', async () => {
    const db = mock({'goals.select':{data:{id:'g'}}})
    expect(await api.getGoal('g')).toEqual({id:'g'})
    expect(db.calls[0]).toMatchObject({table:'goals',op:'select',filters:[['eq','id','g']]})
  })
  it('getGoal: propagates database error (2)', async () => {
    mock({'goals.select':{error:denied}})
    await expect(api.getGoal('g')).rejects.toMatchObject({key:'forbidden'})
  })
  it('createGoal: returns result and scopes request (3)', async () => {
    const db = mock({'goals.insert':{data:{id:'g'}}})
    expect(await api.createGoal({relationshipId:'r',values:{title:'Trip',category:'vacation'}})).toEqual({id:'g'})
    expect(db.calls[0]).toMatchObject({table:'goals',op:'insert',filters:[],payload:{relationship_id:'r',created_by:'u',title:'Trip',description:null,category:'vacation',target_amount:null,deadline:null}})
  })
  it('createGoal: propagates database error (3)', async () => {
    mock({'goals.insert':{error:denied}})
    await expect(api.createGoal({relationshipId:'r',values:{title:'Trip',category:'vacation'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('createGoal: rejects unauthenticated user (3)', async () => {
    const db = mock({},null)
    await expect(api.createGoal({relationshipId:'r',values:{title:'Trip',category:'vacation'}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('updateGoal: returns result and scopes request (4)', async () => {
    const db = mock({'goals.update':{data:{id:'g'}}})
    expect(await api.updateGoal({goalId:'g',values:{title:'Trip',category:'vacation',description:'Plan',targetAmount:100,deadline:'2027-01-01'}})).toEqual({id:'g'})
    expect(db.calls[0]).toMatchObject({table:'goals',op:'update',filters:[['eq','id','g']],payload:{title:'Trip',description:'Plan',category:'vacation',target_amount:100,deadline:'2027-01-01'}})
  })
  it('updateGoal: propagates database error (4)', async () => {
    mock({'goals.update':{error:denied}})
    await expect(api.updateGoal({goalId:'g',values:{title:'Trip',category:'vacation',description:'Plan',targetAmount:100,deadline:'2027-01-01'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('deleteGoal: returns result and scopes request (5)', async () => {
    const db = mock({'goals.delete':{data:null}})
    expect(await api.deleteGoal('g')).toEqual('g')
    expect(db.calls[0]).toMatchObject({table:'goals',op:'delete',filters:[['eq','id','g']]})
  })
  it('deleteGoal: propagates database error (5)', async () => {
    mock({'goals.delete':{error:denied}})
    await expect(api.deleteGoal('g')).rejects.toMatchObject({key:'forbidden'})
  })

})
