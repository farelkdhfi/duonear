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
describe('savings api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('getGoalSavings: returns result and scopes request (1)', async () => {
    const db = mock({'savings.select':{data:[]}})
    expect(await api.getGoalSavings('g')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'savings',op:'select',filters:[['eq','goal_id','g'],['order','created_at',{ascending:false}]]})
  })
  it('getGoalSavings: propagates database error (1)', async () => {
    mock({'savings.select':{error:denied}})
    await expect(api.getGoalSavings('g')).rejects.toMatchObject({key:'forbidden'})
  })
  it('createSaving: returns result and scopes request (2)', async () => {
    const db = mock({'savings.insert':{data:{id:'s'}}})
    expect(await api.createSaving({relationshipId:'r',goalId:'g',amount:1000})).toEqual({id:'s'})
    expect(db.calls[0]).toMatchObject({table:'savings',op:'insert',filters:[],payload:{relationship_id:'r',goal_id:'g',user_id:'u',amount:1000,note:null}})
  })
  it('createSaving: propagates database error (2)', async () => {
    mock({'savings.insert':{error:denied}})
    await expect(api.createSaving({relationshipId:'r',goalId:'g',amount:1000})).rejects.toMatchObject({key:'forbidden'})
  })
  it('createSaving: rejects unauthenticated user (2)', async () => {
    const db = mock({},null)
    await expect(api.createSaving({relationshipId:'r',goalId:'g',amount:1000})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('deleteSaving: returns result and scopes request (3)', async () => {
    const db = mock({'savings.delete':{data:null}})
    expect(await api.deleteSaving('s')).toEqual('s')
    expect(db.calls[0]).toMatchObject({table:'savings',op:'delete',filters:[['eq','id','s']]})
  })
  it('deleteSaving: propagates database error (3)', async () => {
    mock({'savings.delete':{error:denied}})
    await expect(api.deleteSaving('s')).rejects.toMatchObject({key:'forbidden'})
  })
  it('normalizes profile arrays and nulls', async () => {
    mock({ 'savings.select': {data:[{id:'s1',profile:[{display_name:'A'}]}, {id:'s2',profile:[]}, {id:'s3',profile:{display_name:'B'}}]} })
    expect(await api.getGoalSavings('g')).toEqual([{id:'s1',profile:{display_name:'A'}},{id:'s2',profile:null},{id:'s3',profile:{display_name:'B'}}])
  })
  it('returns no summary rows without querying savings', async () => {
    const db = mock({'goals.select':{data:[]}})
    expect(await api.getGoalsWithSavingsSummary('r')).toEqual([])
    expect(db.calls).toHaveLength(1)
  })
  it('groups savings by goal and preserves empty goals', async () => {
    const db = mock({'goals.select':{data:[{id:'g1'},{id:'g2'}]},'savings.select':{data:[{goal_id:'g1',amount:100,profile:[{display_name:'A'}]},{goal_id:'g1',amount:200,profile:[]},{goal_id:'other',amount:500,profile:null}]}})
    expect(await api.getGoalsWithSavingsSummary('r')).toEqual([{id:'g1',savings:[{goal_id:'g1',amount:100,profile:{display_name:'A'}},{goal_id:'g1',amount:200,profile:null}]},{id:'g2',savings:[]}])
    expect(db.calls[1].filters).toContainEqual(['in','goal_id',['g1','g2']])
  })
  it('propagates goal summary errors', async () => {
    mock({'goals.select':{error:denied}})
    await expect(api.getGoalsWithSavingsSummary('r')).rejects.toMatchObject({key:'forbidden'})
  })
  it('propagates savings summary errors', async () => {
    mock({'goals.select':{data:[{id:'g'}]},'savings.select':{error:denied}})
    await expect(api.getGoalsWithSavingsSummary('r')).rejects.toMatchObject({key:'forbidden'})
  })
})
