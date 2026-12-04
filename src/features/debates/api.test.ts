import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
const mocks=vi.hoisted(()=>({create:vi.fn(),invoke:vi.fn(),subscription:vi.fn(),rooms:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:mocks.create}))
vi.mock('../subscription/api',()=>({getMySubscription:mocks.subscription,getDebateRoomsCreatedThisMonth:mocks.rooms}))
import * as api from './api'
const room={id:'d',relationship_id:'r'}
const failure={message:'denied',code:'42501'}
function setup(config:FakeSupabaseConfig={},user:{id:string}|null={id:'u'}) {
  const db=createFakeSupabase(config,user)
  mocks.create.mockReturnValue({...db,functions:{invoke:mocks.invoke}})
  return db
}
beforeEach(()=>{vi.resetAllMocks();mocks.subscription.mockResolvedValue(null);mocks.rooms.mockResolvedValue(0)})
describe('debate API',()=>{
  it('lists rooms in relationship newest first',async()=>{
    const db=setup({'debates.select':{data:[room]}})
    expect(await api.getDebates('r')).toEqual([room]);expect(db.calls[0].filters).toEqual([['eq','relationship_id','r'],['order','created_at',{ascending:false}]])
  })
  it('loads room by id',async()=>{const db=setup({'debates.select':{data:room}});expect(await api.getDebate('d')).toEqual(room);expect(db.calls[0].filters).toEqual([['eq','id','d']])})
  it('creates free room with default persona and limit',async()=>{
    const db=setup({'debates.insert':{data:room}})
    expect(await api.createDebate({relationshipId:'r',title:'Topic'})).toEqual(room)
    expect(mocks.rooms).toHaveBeenCalledWith('r')
    expect(db.calls[0].payload).toEqual({relationship_id:'r',created_by:'u',title:'Topic',ai_persona:'formal',max_messages:3})
  })
  it('blocks room at monthly limit',async()=>{const db=setup();mocks.rooms.mockResolvedValue(3);await expect(api.createDebate({relationshipId:'r',title:'Topic'})).rejects.toMatchObject({key:'roomLimitReached',params:{max:3}});expect(db.from).not.toHaveBeenCalled()})
  it('uses paid limits and chosen persona',async()=>{
    const db=setup({'debates.insert':{data:room}});mocks.subscription.mockResolvedValue({max_debate_messages_per_room:20,max_debate_rooms_per_month:10});mocks.rooms.mockResolvedValue(3)
    await api.createDebate({relationshipId:'r',title:'Topic',aiPersona:'lembut'});expect(db.calls[0].payload).toMatchObject({max_messages:20,ai_persona:'lembut'})
  })
  it('handles unlimited plan',async()=>{const db=setup({'debates.insert':{data:room}});mocks.subscription.mockResolvedValue({max_debate_messages_per_room:null,max_debate_rooms_per_month:null});await api.createDebate({relationshipId:'r',title:'Topic'});expect(mocks.rooms).not.toHaveBeenCalled();expect(db.calls[0].payload).toMatchObject({max_messages:999999})})
  it.each([()=>api.createDebate({relationshipId:'r',title:'Topic'}),()=>api.sendDebateMessage({debateId:'d',content:'Hi'}),()=>api.requestAiAnalysis({debateId:'d'})])('blocks unauthenticated mutation',async fn=>{const db=setup({},null);await expect(fn()).rejects.toMatchObject({key:'notAuthenticated'});expect(db.from).not.toHaveBeenCalled();expect(mocks.invoke).not.toHaveBeenCalled()})
  it('updates persona',async()=>{const db=setup();expect(await api.updateDebatePersona({debateId:'d',aiPersona:'lebay'})).toBe('d');expect(db.calls[0]).toMatchObject({op:'update',payload:{ai_persona:'lebay'},filters:[['eq','id','d']]})})
  it('deletes room by id',async()=>{const db=setup();expect(await api.deleteDebate('d')).toBe('d');expect(db.calls[0]).toMatchObject({op:'delete',filters:[['eq','id','d']]})})
  it('lists chronological messages',async()=>{const db=setup({'debate_messages.select':{data:[{id:'m'}]}});expect(await api.getDebateMessages('d')).toEqual([{id:'m'}]);expect(db.calls[0].filters).toEqual([['eq','debate_id','d'],['order','created_at',{ascending:true}]])})
  it('inserts user message with authenticated sender',async()=>{const db=setup({'debate_messages.insert':{data:{id:'m'}}});expect(await api.sendDebateMessage({debateId:'d',content:'Hi'})).toEqual({id:'m'});expect(db.calls[0].payload).toEqual({debate_id:'d',sender_id:'u',role:'user',content:'Hi'})})
  it.each([false,true])('clears processing flag even on AI failure (%s)',async fail=>{
    const db=setup();mocks.invoke.mockResolvedValue(fail?{error:failure}:{data:{ok:true},error:null})
    const promise=api.requestAiAnalysis({debateId:'d',mode:'final_verdict',provider:'groq'})
    if(fail) await expect(promise).rejects.toMatchObject({key:'forbidden'});else expect(await promise).toEqual({ok:true})
    expect(mocks.invoke).toHaveBeenCalledWith('analyze-debate',{body:{debateId:'d',mode:'final_verdict',provider:'groq'}})
    expect(db.calls).toHaveLength(2);expect(db.calls[0].payload).toEqual({ai_processing_requested_by:'u',ai_processing_started_at:expect.any(String)});expect(db.calls[1].payload).toEqual({ai_processing_requested_by:null,ai_processing_started_at:null})
  })
  it('passes the requested locale without changing the AI operation', async () => { setup(); mocks.invoke.mockResolvedValue({data:{},error:null}); await api.requestAiAnalysis({debateId:'d', locale:'en'}); expect(mocks.invoke).toHaveBeenCalledWith('analyze-debate',{body:{debateId:'d',mode:'comment',provider:undefined,locale:'en'}}) })
  it('defaults analysis mode to comment',async()=>{setup();mocks.invoke.mockResolvedValue({data:{},error:null});await api.requestAiAnalysis({debateId:'d'});expect(mocks.invoke).toHaveBeenCalledWith('analyze-debate',{body:{debateId:'d',mode:'comment',provider:undefined}})})
  it('does not invoke AI when setting flag fails',async()=>{setup({'debates.update':{error:failure}});await expect(api.requestAiAnalysis({debateId:'d'})).rejects.toMatchObject({key:'forbidden'});expect(mocks.invoke).not.toHaveBeenCalled()})
  it('resolves via RPC',async()=>{const db=setup();expect(await api.resolveDebate('d')).toBe('d');expect(db.rpc).toHaveBeenCalledWith('resolve_debate',{p_debate_id:'d'})})
  it.each([
    ['debates.select',()=>api.getDebates('r')],['debates.select',()=>api.getDebate('d')],['debates.insert',()=>api.createDebate({relationshipId:'r',title:'Topic'})],['debates.update',()=>api.updateDebatePersona({debateId:'d',aiPersona:'formal'})],['debates.delete',()=>api.deleteDebate('d')],['debate_messages.select',()=>api.getDebateMessages('d')],['debate_messages.insert',()=>api.sendDebateMessage({debateId:'d',content:'Hi'})],['rpc.resolve_debate',()=>api.resolveDebate('d')],
  ] as const)('maps database failure %s',async(key,fn)=>{setup({[key]:{error:failure}});await expect(fn()).rejects.toMatchObject({key:'forbidden'})})
})
