import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from './api'
const db = vi.hoisted(() => ({rpc:vi.fn(),from:vi.fn(),auth:{getUser:vi.fn()}}))
vi.mock('@/lib/supabase/client', () => ({createClient: () => db}))
const denied = {code:'42501',message:'denied'}
beforeEach(() => vi.resetAllMocks())

describe('activities API', () => {
  it('getRelationshipActivities calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{id:'a'}],error:null})
    expect(await api.getRelationshipActivities({relationshipId:'r',before:'2027-01-01',limit:5})).toEqual([{id:'a'}])
    expect(db.rpc).toHaveBeenCalledWith('get_relationship_activities',{p_relationship_id:'r',p_limit:5,p_before:'2027-01-01'})
  })
  it('getRelationshipActivities propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getRelationshipActivities({relationshipId:'r',before:'2027-01-01',limit:5})).rejects.toMatchObject({key:'forbidden'})
  })
  it('getRelationshipActivities handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getRelationshipActivities({relationshipId:'r'})).toEqual([])
  })
  it('uses default page size and null cursor', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    await api.getRelationshipActivities({relationshipId:'r'})
    expect(db.rpc).toHaveBeenCalledWith('get_relationship_activities',{p_relationship_id:'r',p_limit:30,p_before:null})
  })
})
