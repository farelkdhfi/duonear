import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, createTestUser, type TestUser } from '../helpers/integration'

describe('Relationship authorization (local database)',()=>{
  const admin=adminClient()
  const users:TestUser[]=[]
  let a:TestUser, b:TestUser, outsider:TestUser
  let relationshipId:string
  let inviteCode:string
  beforeAll(async()=>{
    a=await createTestUser(admin,'rela');users.push(a)
    b=await createTestUser(admin,'relb');users.push(b)
    outsider=await createTestUser(admin,'relout');users.push(outsider)
    const created=await a.client.rpc('create_relationship',{p_relationship_name:'Test Couple',p_started_at:'2024-01-01'})
    if(created.error||!created.data)throw new Error(`create relationship: ${created.error?.message}`)
    relationshipId=created.data.id;inviteCode=created.data.invite_code
    const joined=await b.client.rpc('join_relationship',{p_invite_code:inviteCode.toLowerCase()})
    if(joined.error)throw new Error(`join relationship: ${joined.error.message}`)
  })
  afterAll(async()=>{
    if(relationshipId){const result=await admin.from('relationships').delete().eq('id',relationshipId);expect(result.error).toBeNull()}
    for(const user of users){const result=await admin.auth.admin.deleteUser(user.id);expect(result.error).toBeNull()}
  })
  it('both partners resolve same relationship with two members',async()=>{
    for(const user of [a,b]){const result=await user.client.rpc('get_my_relationship');expect(result.error).toBeNull();expect(result.data).toEqual([expect.objectContaining({relationship_id:relationshipId,member_count:2})])}
  })
  it('outsider has no relationship',async()=>{const result=await outsider.client.rpc('get_my_relationship');expect(result.error).toBeNull();expect(result.data).toEqual([])})
  it('rejects duplicate creation by existing member',async()=>{const result=await a.client.rpc('create_relationship',{p_relationship_name:'Duplicate',p_started_at:'2024-01-01'});expect(result.error?.message).toMatch(/already belongs/i)})
  it('rejects joining full relationship',async()=>{const result=await outsider.client.rpc('join_relationship',{p_invite_code:inviteCode});expect(result.error?.message).toMatch(/two members/i)})
  it('rejects invalid invite code',async()=>{const result=await outsider.client.rpc('join_relationship',{p_invite_code:'NOT-A-VALID-INVITE'});expect(result.error?.message).toMatch(/invalid invite code/i)})
  it('allows member to read relationship but hides from outsider',async()=>{const own=await a.client.from('relationships').select('id').eq('id',relationshipId);expect(own.error).toBeNull();expect(own.data).toEqual([{id:relationshipId}]);const other=await outsider.client.from('relationships').select('id').eq('id',relationshipId);expect(other.error).toBeNull();expect(other.data).toEqual([])})
  it('prevents outsider modifying relationship',async()=>{const result=await outsider.client.from('relationships').update({relationship_name:'Tampered'}).eq('id',relationshipId).select('id');expect(result.error).toBeNull();expect(result.data).toEqual([]);const actual=await admin.from('relationships').select('relationship_name').eq('id',relationshipId).single();expect(actual.error).toBeNull();expect(actual.data?.relationship_name).toBe('Test Couple')})
  it('allows partner profile read but hides it from outsider',async()=>{const partner=await a.client.from('profiles').select('id').eq('id',b.id);expect(partner.error).toBeNull();expect(partner.data).toEqual([{id:b.id}]);const other=await outsider.client.from('profiles').select('id').eq('id',b.id);expect(other.error).toBeNull();expect(other.data).toEqual([])})
  it('prevents partner modifying the other profile',async()=>{const before=await admin.from('profiles').select('display_name').eq('id',b.id).single();expect(before.error).toBeNull();const result=await a.client.from('profiles').update({display_name:'Tampered'}).eq('id',b.id).select('id');expect(result.error).toBeNull();expect(result.data).toEqual([]);const after=await admin.from('profiles').select('display_name').eq('id',b.id).single();expect(after.error).toBeNull();expect(after.data).toEqual(before.data)})
})
