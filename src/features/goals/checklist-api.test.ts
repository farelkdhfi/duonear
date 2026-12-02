import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
import { createClient } from '@/lib/supabase/client'
import * as api from './checklist-api'
vi.mock('@/lib/supabase/client', () => ({ createClient: vi.fn() }))
const denied = {code:'42501',message:'denied'}
function mock(config: FakeSupabaseConfig = {}, user: {id:string} | null = {id:'u'}) {
  const db = createFakeSupabase(config,user)
  vi.mocked(createClient).mockReturnValue(db as unknown as ReturnType<typeof createClient>)
  return db
}
describe('goals-checklist checklist-api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('getChecklist: returns result and scopes request (1)', async () => {
    const db = mock({'goal_checklists.select':{data:[]}})
    expect(await api.getChecklist('g')).toEqual([])
    expect(db.calls[0]).toMatchObject({table:'goal_checklists',op:'select',filters:[['eq','goal_id','g'],['order','position',{ascending:true}]]})
  })
  it('getChecklist: propagates database error (1)', async () => {
    mock({'goal_checklists.select':{error:denied}})
    await expect(api.getChecklist('g')).rejects.toMatchObject({key:'forbidden'})
  })
  it('createChecklistItem: returns result and scopes request (2)', async () => {
    const db = mock({'goal_checklists.insert':{data:{id:'i'}}})
    expect(await api.createChecklistItem({goalId:'g',title:'Pack'})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'goal_checklists',op:'insert',filters:[],payload:{goal_id:'g',title:'Pack'}})
  })
  it('createChecklistItem: propagates database error (2)', async () => {
    mock({'goal_checklists.insert':{error:denied}})
    await expect(api.createChecklistItem({goalId:'g',title:'Pack'})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleChecklistItem: returns result and scopes request (3)', async () => {
    const db = mock({'goal_checklists.update':{data:{id:'i'}}})
    expect(await api.toggleChecklistItem({id:'i',isCompleted:true})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'goal_checklists',op:'update',filters:[['eq','id','i']],payload:{is_completed:true,completed_by:'u',completed_at:expect.any(String)}})
  })
  it('toggleChecklistItem: propagates database error (3)', async () => {
    mock({'goal_checklists.update':{error:denied}})
    await expect(api.toggleChecklistItem({id:'i',isCompleted:true})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleChecklistItem: rejects unauthenticated user (3)', async () => {
    const db = mock({},null)
    await expect(api.toggleChecklistItem({id:'i',isCompleted:true})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('toggleChecklistItem: returns result and scopes request (4)', async () => {
    const db = mock({'goal_checklists.update':{data:{id:'i'}}})
    expect(await api.toggleChecklistItem({id:'i',isCompleted:false})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'goal_checklists',op:'update',filters:[['eq','id','i']],payload:{is_completed:false,completed_by:null,completed_at:null}})
  })
  it('toggleChecklistItem: propagates database error (4)', async () => {
    mock({'goal_checklists.update':{error:denied}})
    await expect(api.toggleChecklistItem({id:'i',isCompleted:false})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleChecklistItem: rejects unauthenticated user (4)', async () => {
    const db = mock({},null)
    await expect(api.toggleChecklistItem({id:'i',isCompleted:false})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('deleteChecklistItem: returns result and scopes request (5)', async () => {
    const db = mock({'goal_checklists.delete':{data:null}})
    expect(await api.deleteChecklistItem('i')).toEqual(undefined)
    expect(db.calls[0]).toMatchObject({table:'goal_checklists',op:'delete',filters:[['eq','id','i']]})
  })
  it('deleteChecklistItem: propagates database error (5)', async () => {
    mock({'goal_checklists.delete':{error:denied}})
    await expect(api.deleteChecklistItem('i')).rejects.toMatchObject({key:'forbidden'})
  })

})
