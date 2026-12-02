import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, type TestCouple } from '../helpers/integration'

describe('Core features: database isolation and constraints', () => {
  const admin = adminClient()
  let couple: TestCouple
  let outsider: TestCouple
  const ids: Record<string, string> = {}
  const day = '2027-01-01'
  beforeAll(async () => {
    couple = await createTestCouple(admin)
    outsider = await createTestCouple(admin)
    const r = couple.relationshipId
    const u = couple.a.id
    const db = couple.a.client
    async function insert(table: string, payload: Record<string, unknown>) {
      const { data, error } = await db.from(table).insert(payload).select('id').single()
      if (error || !data) throw new Error(`${table} fixture: ${error?.message}`)
      ids[table] = data.id
    }
    await insert('goals', {relationship_id:r,created_by:u,title:'IT goal',category:'savings',target_amount:1000})
    await insert('goal_checklists', {goal_id:ids.goals,title:'IT task'})
    await insert('savings', {relationship_id:r,goal_id:ids.goals,user_id:u,amount:100})
    await insert('daily_checkins', {relationship_id:r,user_id:u,checkin_date:day,mood:'happy',energy:5,stress:3})
    await insert('planner_events', {relationship_id:r,created_by:u,title:'IT event',event_date:day,category:'travel',is_all_day:true})
    await insert('notes', {relationship_id:r,created_by:u,last_edited_by:u,title:'IT note'})
    await insert('note_checklist_items', {note_id:ids.notes,content:'IT checklist',position:0})
  })
  afterAll(async () => {
    await cleanupCouple(admin, outsider)
    await cleanupCouple(admin, couple)
  })
  const tables = ['goals','goal_checklists','savings','daily_checkins','planner_events','notes','note_checklist_items']
  it.each(tables)('partner can read %s but unrelated couple cannot', async table => {
    const allowed = await couple.b.client.from(table).select('id').eq('id',ids[table])
    expect(allowed.error).toBeNull()
    expect(allowed.data).toEqual([{id:ids[table]}])
    const denied = await outsider.a.client.from(table).select('id').eq('id',ids[table])
    expect(denied.error).toBeNull()
    expect(denied.data).toEqual([])
  })
  it.each([
    {table:'goals',patch:{title:'unauthorized'}},
    {table:'notes',patch:{title:'unauthorized'}},
    {table:'planner_events',patch:{title:'unauthorized'}},
    {table:'goal_checklists',patch:{title:'unauthorized'}},
    {table:'note_checklist_items',patch:{content:'unauthorized'}},
    {table:'daily_checkins',patch:{energy:9}},
    {table:'savings',patch:{amount:999}},
  ])('unrelated couple cannot update $table', async ({table,patch}) => {
    const before = await admin.from(table).select('*').eq('id',ids[table]).single()
    expect(before.error).toBeNull()
    const result = await outsider.a.client.from(table).update(patch).eq('id',ids[table]).select('id')
    if (!result.error) expect(result.data).toEqual([])
    const after = await admin.from(table).select('*').eq('id',ids[table]).single()
    expect(after.error).toBeNull()
    expect(after.data).toEqual(before.data)
  })
  it('partner can complete shared goal checklist', async () => {
    const {data,error} = await couple.b.client.from('goal_checklists').update({is_completed:true,completed_by:couple.b.id,completed_at:new Date().toISOString()}).eq('id',ids.goal_checklists).select('is_completed,completed_by').single()
    expect(error).toBeNull()
    expect(data).toEqual({is_completed:true,completed_by:couple.b.id})
  })
  it('partner cannot delete another user saving', async () => {
    const result = await couple.b.client.from('savings').delete().eq('id',ids.savings).select('id')
    if (!result.error) expect(result.data).toEqual([])
    const {data,error} = await admin.from('savings').select('amount').eq('id',ids.savings).single()
    expect(error).toBeNull()
    expect(Number(data?.amount)).toBe(100)
  })
  it.each([0,-1])('rejects invalid saving amount %s', async amount => {
    const {error} = await couple.a.client.from('savings').insert({relationship_id:couple.relationshipId,goal_id:ids.goals,user_id:couple.a.id,amount})
    expect(error?.code).toBe('23514')
  })
  it('partner cannot overwrite another user check-in', async () => {
    const result = await couple.b.client.from('daily_checkins').update({energy:9}).eq('id',ids.daily_checkins).select('id')
    if (!result.error) expect(result.data).toEqual([])
    const {data,error} = await admin.from('daily_checkins').select('energy').eq('id',ids.daily_checkins).single()
    expect(error).toBeNull()
    expect(data?.energy).toBe(5)
  })
  it('rejects out-of-range check-in scores', async () => {
    const {error} = await couple.a.client.from('daily_checkins').update({stress:11}).eq('id',ids.daily_checkins)
    expect(error?.code).toBe('23514')
  })
  it('records check-in history and increments own edit count', async () => {
    const db = couple.a.client
    const args = {p_relationship_id:couple.relationshipId,p_date:day}
    const before = await db.rpc('get_checkin_edit_count_today',args)
    expect(before.error).toBeNull()
    const changed = await db.from('daily_checkins').update({energy:6}).eq('id',ids.daily_checkins).select('id').single()
    expect(changed.error).toBeNull()
    const after = await db.rpc('get_checkin_edit_count_today',args)
    expect(after.error).toBeNull()
    expect(after.data).toBe(Number(before.data)+1)
  })
  it('rejects a planner event ending before it starts', async () => {
    const {error} = await couple.a.client.from('planner_events').insert({relationship_id:couple.relationshipId,created_by:couple.a.id,title:'Invalid time',event_date:day,is_all_day:false,start_time:'12:00',end_time:'11:00'})
    expect(error?.code).toBe('23514')
  })
  it('notes RPC returns shared notes only to members', async () => {
    const args = {p_relationship_id:couple.relationshipId}
    const allowed = await couple.b.client.rpc('get_relationship_notes',args)
    expect(allowed.error).toBeNull()
    expect(allowed.data).toEqual(expect.arrayContaining([expect.objectContaining({id:ids.notes})]))
    const denied = await outsider.a.client.rpc('get_relationship_notes',args)
    expect(denied.error).toBeNull()
    expect(denied.data).toEqual([])
  })
  it('partner can edit shared note', async () => {
    const {data,error} = await couple.b.client.from('notes').update({title:'Partner edited',last_edited_by:couple.b.id}).eq('id',ids.notes).select('title,last_edited_by').single()
    expect(error).toBeNull()
    expect(data).toEqual({title:'Partner edited',last_edited_by:couple.b.id})
  })
})
