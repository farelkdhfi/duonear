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
describe('notes api', () => {
  beforeEach(() => vi.clearAllMocks())
  it('createNote: returns result and scopes request (1)', async () => {
    const db = mock({'notes.insert':{data:{id:'n'}}})
    expect(await api.createNote({relationshipId:'r',values:{title:'Trip'}})).toEqual({id:'n'})
    expect(db.calls[0]).toMatchObject({table:'notes',op:'insert',filters:[],payload:{relationship_id:'r',created_by:'u',last_edited_by:'u',title:'Trip',content:null,category:null}})
  })
  it('createNote: propagates database error (1)', async () => {
    mock({'notes.insert':{error:denied}})
    await expect(api.createNote({relationshipId:'r',values:{title:'Trip'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('createNote: rejects unauthenticated user (1)', async () => {
    const db = mock({},null)
    await expect(api.createNote({relationshipId:'r',values:{title:'Trip'}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('updateNote: returns result and scopes request (2)', async () => {
    const db = mock({'notes.update':{data:{id:'n'}}})
    expect(await api.updateNote({noteId:'n',values:{title:'Trip',content:'Plan',category:'Travel'}})).toEqual({id:'n'})
    expect(db.calls[0]).toMatchObject({table:'notes',op:'update',filters:[['eq','id','n']],payload:{title:'Trip',content:'Plan',category:'Travel',last_edited_by:'u'}})
  })
  it('updateNote: propagates database error (2)', async () => {
    mock({'notes.update':{error:denied}})
    await expect(api.updateNote({noteId:'n',values:{title:'Trip',content:'Plan',category:'Travel'}})).rejects.toMatchObject({key:'forbidden'})
  })
  it('updateNote: rejects unauthenticated user (2)', async () => {
    const db = mock({},null)
    await expect(api.updateNote({noteId:'n',values:{title:'Trip',content:'Plan',category:'Travel'}})).rejects.toMatchObject({key:'notAuthenticated'})
    expect(db.calls).toHaveLength(0)
  })
  it('deleteNote: returns result and scopes request (3)', async () => {
    const db = mock({'notes.delete':{data:null}})
    expect(await api.deleteNote('n')).toEqual('n')
    expect(db.calls[0]).toMatchObject({table:'notes',op:'delete',filters:[['eq','id','n']]})
  })
  it('deleteNote: propagates database error (3)', async () => {
    mock({'notes.delete':{error:denied}})
    await expect(api.deleteNote('n')).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleNotePin: returns result and scopes request (4)', async () => {
    const db = mock({'notes.update':{data:null}})
    expect(await api.toggleNotePin({noteId:'n',isPinned:true})).toEqual('n')
    expect(db.calls[0]).toMatchObject({table:'notes',op:'update',filters:[['eq','id','n']],payload:{is_pinned:true}})
  })
  it('toggleNotePin: propagates database error (4)', async () => {
    mock({'notes.update':{error:denied}})
    await expect(api.toggleNotePin({noteId:'n',isPinned:true})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleNoteFavorite: returns result and scopes request (5)', async () => {
    const db = mock({'notes.update':{data:null}})
    expect(await api.toggleNoteFavorite({noteId:'n',isFavorite:false})).toEqual('n')
    expect(db.calls[0]).toMatchObject({table:'notes',op:'update',filters:[['eq','id','n']],payload:{is_favorite:false}})
  })
  it('toggleNoteFavorite: propagates database error (5)', async () => {
    mock({'notes.update':{error:denied}})
    await expect(api.toggleNoteFavorite({noteId:'n',isFavorite:false})).rejects.toMatchObject({key:'forbidden'})
  })
  it('addChecklistItem: returns result and scopes request (6)', async () => {
    const db = mock({'note_checklist_items.insert':{data:{id:'i'}}})
    expect(await api.addChecklistItem({noteId:'n',content:'Pack',position:2})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'note_checklist_items',op:'insert',filters:[],payload:{note_id:'n',content:'Pack',position:2}})
  })
  it('addChecklistItem: propagates database error (6)', async () => {
    mock({'note_checklist_items.insert':{error:denied}})
    await expect(api.addChecklistItem({noteId:'n',content:'Pack',position:2})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleChecklistItem: returns result and scopes request (7)', async () => {
    const db = mock({'note_checklist_items.update':{data:{id:'i'}}})
    expect(await api.toggleChecklistItem({itemId:'i',isCompleted:true})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'note_checklist_items',op:'update',filters:[['eq','id','i']],payload:{is_completed:true,completed_by:'u',completed_at:expect.any(String)}})
  })
  it('toggleChecklistItem: propagates database error (7)', async () => {
    mock({'note_checklist_items.update':{error:denied}})
    await expect(api.toggleChecklistItem({itemId:'i',isCompleted:true})).rejects.toMatchObject({key:'forbidden'})
  })
  it('toggleChecklistItem: returns result and scopes request (8)', async () => {
    const db = mock({'note_checklist_items.update':{data:{id:'i'}}})
    expect(await api.toggleChecklistItem({itemId:'i',isCompleted:false})).toEqual({id:'i'})
    expect(db.calls[0]).toMatchObject({table:'note_checklist_items',op:'update',filters:[['eq','id','i']],payload:{is_completed:false,completed_by:null,completed_at:null}})
  })
  it('toggleChecklistItem: propagates database error (8)', async () => {
    mock({'note_checklist_items.update':{error:denied}})
    await expect(api.toggleChecklistItem({itemId:'i',isCompleted:false})).rejects.toMatchObject({key:'forbidden'})
  })
  it('deleteChecklistItem: returns result and scopes request (9)', async () => {
    const db = mock({'note_checklist_items.delete':{data:null}})
    expect(await api.deleteChecklistItem('i')).toEqual('i')
    expect(db.calls[0]).toMatchObject({table:'note_checklist_items',op:'delete',filters:[['eq','id','i']]})
  })
  it('deleteChecklistItem: propagates database error (9)', async () => {
    mock({'note_checklist_items.delete':{error:denied}})
    await expect(api.deleteChecklistItem('i')).rejects.toMatchObject({key:'forbidden'})
  })
  it('returns note RPC results scoped to relationship', async () => {
    const db = mock({'rpc.get_relationship_notes':{data:[{id:'n'}]}})
    expect(await api.getNotes('r')).toEqual([{id:'n'}])
    expect(db.rpcCalls).toEqual([{name:'get_relationship_notes',args:{p_relationship_id:'r'}}])
  })
  it('normalizes empty note RPC results', async () => {
    mock({'rpc.get_relationship_notes':{data:null}})
    expect(await api.getNotes('r')).toEqual([])
  })
  it('propagates note RPC errors', async () => {
    mock({'rpc.get_relationship_notes':{error:denied}})
    await expect(api.getNotes('r')).rejects.toMatchObject({key:'forbidden'})
  })
  it('creates checklist rows in the original order', async () => {
    const db = mock({'notes.insert':{data:{id:'n'}}})
    await api.createNote({relationshipId:'r',values:{title:'Trip',checklistItems:['Pack','Book']}})
    expect(db.calls[1]).toMatchObject({table:'note_checklist_items',op:'insert',payload:[{note_id:'n',content:'Pack',position:0},{note_id:'n',content:'Book',position:1}]})
  })
  it('reports checklist insertion failure', async () => {
    mock({'notes.insert':{data:{id:'n'}},'note_checklist_items.insert':{error:denied}})
    await expect(api.createNote({relationshipId:'r',values:{title:'Trip',checklistItems:['Pack']}})).rejects.toMatchObject({key:'forbidden'})
  })
})
