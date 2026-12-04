import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase } from '@/tests/helpers/fake-supabase'
import type { FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
const mocks = vi.hoisted(() => ({ create: vi.fn(), invoke: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  from: (...args: unknown[]) => mocks.create().from(...args),
  rpc: (...args: unknown[]) => mocks.create().rpc(...args),
  auth: { getUser: () => mocks.create().auth.getUser() },
  functions: { invoke: mocks.invoke },
}) }))
import * as api from './api'
const conversation = { id: 'c', user_id: 'u', relationship_id: 'r' }
const failure = { message: 'database failure' }
function setup(config: FakeSupabaseConfig = {}, user: {id:string} | null = {id:'u'}) {
  const db = createFakeSupabase(config, user)
  mocks.create.mockReturnValue(db)
  return db
}
beforeEach(() => { mocks.create.mockReset(); mocks.invoke.mockReset() })
describe('AI assistant API', () => {
  it('returns existing conversation scoped to owner and relationship', async () => {
    const db = setup({'ai_assistant_conversations.select': {data:conversation}})
    expect(await api.getOrCreateActiveConversation('r')).toEqual(conversation)
    expect(db.calls).toHaveLength(1)
    expect(db.calls[0].filters).toEqual([['eq','user_id','u'],['eq','relationship_id','r'],['order','updated_at',{ascending:false}],['limit',1]])
  })
  it('creates conversation when none exists', async () => {
    const db = setup({'ai_assistant_conversations.insert':{data:conversation}})
    expect(await api.getOrCreateActiveConversation('r')).toEqual(conversation)
    expect(db.calls[1].payload).toEqual({user_id:'u',relationship_id:'r'})
  })
  it('propagates lookup failure without inserting', async () => {
    const db=setup({'ai_assistant_conversations.select':{error:failure}})
    await expect(api.getOrCreateActiveConversation('r')).rejects.toEqual(failure)
    expect(db.calls).toHaveLength(1)
  })
  it('propagates creation failure', async () => {
    setup({'ai_assistant_conversations.insert':{error:failure}})
    await expect(api.getOrCreateActiveConversation('r')).rejects.toEqual(failure)
  })
  it.each([api.getOrCreateActiveConversation,api.startNewConversation,api.getMyConversations])('requires authentication', async fn => {
    const db=setup({},null)
    await expect(fn('r')).rejects.toThrow('Not authenticated')
    expect(db.from).not.toHaveBeenCalled()
  })
  it('loads messages in chronological order', async () => {
    const db=setup({'ai_assistant_messages.select':{data:[{id:'m'}]}})
    expect(await api.getConversationMessages('c')).toEqual([{id:'m'}])
    expect(db.calls[0].filters).toEqual([['eq','conversation_id','c'],['order','created_at',{ascending:true}]])
  })
  it('invokes AI only through mocked edge function', async () => {
    const response={message:{id:'m'},providerUsed:'groq',toolsUsed:[]}
    mocks.invoke.mockResolvedValue({data:response,error:null})
    expect(await api.sendMessage({conversationId:'c',message:'hello',provider:'groq',locale:'en'})).toEqual(response)
    expect(mocks.invoke).toHaveBeenCalledWith('ai-assistant-chat',{body:{conversationId:'c',userMessage:'hello',provider:'groq',locale:'en'}})
  })
  it.each([{data:null,error:failure},{data:{error:'database failure'},error:null}])('rejects AI errors', async result => {
    mocks.invoke.mockResolvedValue(result)
    await expect(api.sendMessage({conversationId:'c',message:'hello'})).rejects.toThrow('database failure')
  })
  it('loads daily usage via RPC', async () => {
    const db=setup({'rpc.get_ai_assistant_messages_sent_today':{data:4}})
    expect(await api.getMessagesSentToday()).toBe(4)
    expect(db.rpc).toHaveBeenCalledWith('get_ai_assistant_messages_sent_today')
  })
  it('starts new conversation', async () => {
    const db=setup({'ai_assistant_conversations.insert':{data:conversation}})
    expect(await api.startNewConversation('r')).toEqual(conversation)
    expect(db.calls[0].payload).toEqual({user_id:'u',relationship_id:'r'})
  })
  it('lists own conversations newest first', async () => {
    const db=setup({'ai_assistant_conversations.select':{data:[conversation]}})
    expect(await api.getMyConversations('r')).toEqual([conversation])
    expect(db.calls[0].filters).toEqual([['eq','user_id','u'],['eq','relationship_id','r'],['order','updated_at',{ascending:false}]])
  })
  it('deletes only requested conversation', async () => {
    const db=setup()
    await api.deleteConversation('c')
    expect(db.calls[0]).toMatchObject({op:'delete',filters:[['eq','id','c']]})
  })
  it.each([{data:{content:'last'},expected:'last'},{data:null,expected:null}])('loads latest preview', async ({data,expected}) => {
    const db=setup({'ai_assistant_messages.select':{data}})
    expect(await api.getLastMessagePreview('c')).toBe(expected)
    expect(db.calls[0].filters).toEqual([['eq','conversation_id','c'],['order','created_at',{ascending:false}],['limit',1]])
  })
  it.each([
    ['ai_assistant_messages.select',()=>api.getConversationMessages('c')],
    ['rpc.get_ai_assistant_messages_sent_today',()=>api.getMessagesSentToday()],
    ['ai_assistant_conversations.insert',()=>api.startNewConversation('r')],
    ['ai_assistant_conversations.select',()=>api.getMyConversations('r')],
    ['ai_assistant_conversations.delete',()=>api.deleteConversation('c')],
    ['ai_assistant_messages.select',()=>api.getLastMessagePreview('c')],
  ] as const)('propagates %s errors', async (key,fn) => {
    setup({[key]:{error:failure}})
    await expect(fn()).rejects.toEqual(failure)
  })
})
