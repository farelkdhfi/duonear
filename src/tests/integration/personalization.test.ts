import type {SupabaseClient} from '@supabase/supabase-js'
import {afterAll,beforeAll,describe,expect,it} from 'vitest'
import {adminClient,createTestCouple,createTestUser,cleanupCouple,type TestCouple,type TestUser} from '../helpers/integration'
describe('personalization database boundaries',()=>{
  let admin:SupabaseClient
  let couple:TestCouple
  let outsider:TestUser
  beforeAll(async()=>{
    admin=adminClient();couple=await createTestCouple(admin);outsider=await createTestUser(admin,'outsider')
  })
  afterAll(async()=>{
    await cleanupCouple(admin,couple)
    if(outsider) await admin.auth.admin.deleteUser(outsider.id)
  })
  it('accumulates screen time for both partners',async()=>{
    const before=await couple.a.client.rpc('get_my_screen_time')
    expect(before.error).toBeNull()
    const baseline=before.data?.total_seconds??0
    const first=await couple.a.client.rpc('add_screen_time',{p_seconds:20})
    expect(first.error).toBeNull();expect(first.data.total_seconds).toBe(baseline+20)
    const second=await couple.b.client.rpc('add_screen_time',{p_seconds:30})
    expect(second.error).toBeNull();expect(second.data.total_seconds).toBe(baseline+50)
    const read=await couple.a.client.rpc('get_my_screen_time')
    expect(read.error).toBeNull();expect(read.data.total_seconds).toBe(baseline+50)
  })
  it.each([0,-1,61])('rejects invalid seconds %s without changing counter',async seconds=>{
    const before=await couple.a.client.rpc('get_my_screen_time')
    expect(before.error).toBeNull()
    const result=await couple.a.client.rpc('add_screen_time',{p_seconds:seconds})
    expect(result.error?.message).toMatch(/Invalid seconds value/i)
    const after=await couple.a.client.rpc('get_my_screen_time')
    expect(after.error).toBeNull();expect(after.data).toEqual(before.data)
  })
  it('rejects tracking without relationship',async()=>{
    const result=await outsider.client.rpc('add_screen_time',{p_seconds:20})
    expect(result.error?.message).toMatch(/not part of any relationship/i)
  })
  it('rejects invalid theme',async()=>{
    const result=await couple.a.client.rpc('set_screen_time_icon_theme',{p_theme:'invalid'})
    expect(result.error?.message).toMatch(/Invalid theme/i)
  })
  it('hides screen time from outsider',async()=>{
    const own=await couple.a.client.from('screen_time_tracking').select('id').eq('relationship_id',couple.relationshipId)
    expect(own.error).toBeNull();expect(own.data).toHaveLength(1)
    const other=await outsider.client.from('screen_time_tracking').select('id').eq('relationship_id',couple.relationshipId)
    expect(other.error).toBeNull();expect(other.data).toEqual([])
  })
  it.each(['share_template_preferences','wrapped_preferences'])('isolates %s preferences',async table=>{
    const created=await couple.a.client.from(table).upsert({relationship_id:couple.relationshipId},{onConflict:'relationship_id'}).select('id').single()
    expect(created.error).toBeNull()
    const partner=await couple.b.client.from(table).select('id').eq('relationship_id',couple.relationshipId)
    expect(partner.error).toBeNull();expect(partner.data).toEqual([{id:created.data?.id}])
    const other=await outsider.client.from(table).select('id').eq('relationship_id',couple.relationshipId)
    expect(other.error).toBeNull();expect(other.data).toEqual([])
    const write=await outsider.client.from(table).upsert({relationship_id:couple.relationshipId},{onConflict:'relationship_id'})
    expect(write.error?.code).toBe('42501')
  })
})
