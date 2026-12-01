import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from './api'
const mocks=vi.hoisted(()=>({rpc:vi.fn(),getUser:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({rpc:mocks.rpc,auth:{getUser:mocks.getUser}})}))
const row={id:'r',relationship_name:'Test'}
const details={relationship:{id:'r'},members:[{user_id:'a'},{user_id:'b'}]}
describe('Relationship API',()=>{
  beforeEach(()=>{vi.resetAllMocks()})
  it('gets first relationship',async()=>{mocks.rpc.mockResolvedValue({data:[row],error:null});await expect(api.getMyRelationship()).resolves.toEqual(row);expect(mocks.rpc).toHaveBeenCalledWith('get_my_relationship')})
  it.each([{data:null},{data:[]}])('returns null when no relationship (%j)',async({data})=>{mocks.rpc.mockResolvedValue({data,error:null});await expect(api.getMyRelationship()).resolves.toBeNull()})
  it('gets details',async()=>{mocks.rpc.mockResolvedValue({data:details,error:null});await expect(api.getMyRelationshipDetails()).resolves.toEqual(details);expect(mocks.rpc).toHaveBeenCalledWith('get_my_relationship_details')})
  it.each([undefined,'2024-01-01'])('creates relationship with date %s',async(startedAt)=>{mocks.rpc.mockResolvedValue({data:row,error:null});await expect(api.createRelationship({relationshipName:'Test',startedAt})).resolves.toEqual(row);expect(mocks.rpc).toHaveBeenCalledWith('create_relationship',{p_relationship_name:'Test',p_started_at:startedAt??null})})
  it('joins by code',async()=>{mocks.rpc.mockResolvedValue({data:row,error:null});await expect(api.joinRelationship('ABCD1234')).resolves.toEqual(row);expect(mocks.rpc).toHaveBeenCalledWith('join_relationship',{p_invite_code:'ABCD1234'})})
  it.each([null,'2024-01-01'])('updates relationship date %s',async(startedAt)=>{mocks.rpc.mockResolvedValue({data:row,error:null});await expect(api.updateRelationship({relationshipName:'Test',startedAt})).resolves.toEqual(row);expect(mocks.rpc).toHaveBeenCalledWith('update_relationship',{p_relationship_name:'Test',p_started_at:startedAt})})
  it('deletes with confirmation',async()=>{mocks.rpc.mockResolvedValue({error:null});await api.deleteMyRelationship('Test');expect(mocks.rpc).toHaveBeenCalledWith('delete_my_relationship',{p_confirmation_name:'Test'})})
  it('cancels pending relationship',async()=>{mocks.rpc.mockResolvedValue({error:null});await api.cancelPendingRelationship();expect(mocks.rpc).toHaveBeenCalledWith('cancel_pending_relationship')})
  it('returns partner instead of current user',async()=>{mocks.getUser.mockResolvedValue({data:{user:{id:'a'}}});mocks.rpc.mockResolvedValue({data:details,error:null});await expect(api.getPartnerName()).resolves.toEqual({user_id:'b'})})
  it('returns null without partner',async()=>{mocks.getUser.mockResolvedValue({data:{user:{id:'a'}}});mocks.rpc.mockResolvedValue({data:{members:[{user_id:'a'}]},error:null});await expect(api.getPartnerName()).resolves.toBeNull()})
  it('rejects unauthenticated partner lookup',async()=>{mocks.getUser.mockResolvedValue({data:{user:null}});await expect(api.getPartnerName()).rejects.toMatchObject({key:'notAuthenticated'});expect(mocks.rpc).not.toHaveBeenCalled()})
  it.each([
    ['get',()=>api.getMyRelationship()],['details',()=>api.getMyRelationshipDetails()],['partner',()=>api.getPartnerName()],['create',()=>api.createRelationship({relationshipName:'Test'})],['join',()=>api.joinRelationship('ABCD1234')],['update',()=>api.updateRelationship({relationshipName:'Test'})],['delete',()=>api.deleteMyRelationship('Test')],['cancel',()=>api.cancelPendingRelationship()],
  ] as const)('maps RPC error for %s',async(_label,call)=>{mocks.getUser.mockResolvedValue({data:{user:{id:'a'}}});mocks.rpc.mockResolvedValue({error:{code:'42501',message:'denied'}});await expect(call()).rejects.toMatchObject({key:'forbidden'})})
})
