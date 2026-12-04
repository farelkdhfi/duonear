import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, type TestCouple } from '../helpers/integration'

const admin = adminClient()
let couple: TestCouple
let conversationId: string
async function conversation() {
  const result = await couple.a.client.from('ai_assistant_conversations')
    .insert({ user_id: couple.a.id, relationship_id: couple.relationshipId }).select('id').single()
  if (result.error) throw result.error
  return result.data.id as string
}
async function setPlan(plan: 'free' | 'plus' | 'pro', expired = false, trial = false) {
  const { data, error } = await admin.from('subscription_plans').select('id').eq('plan_type', plan).single()
  if (error) throw error
  const end = new Date(Date.now() + (expired ? -1 : 1) * 86400000).toISOString()
  const result = await admin.from('subscriptions').update({
    plan_id: data.id, status: trial ? 'trialing' : 'active',
    current_period_end: !trial && plan !== 'free' ? end : null,
    trial_ends_at: trial ? end : null,
  }).eq('relationship_id', couple.relationshipId).select('id').single()
  if (result.error) throw result.error
}
const reserve = (id: string, userId = couple.a.id) => admin.rpc('reserve_ai_assistant_message', {
  p_user_id: userId, p_conversation_id: id, p_content: 'Synthetic quota test',
})
beforeAll(async () => {
  couple = await createTestCouple(admin)
  conversationId = await conversation()
})
afterAll(async () => { await cleanupCouple(admin, couple) })
describe('AI Assistant server-side quota', () => {
  it('rejects authenticated direct calls to the service-only RPC', async () => {
    const result = await couple.a.client.rpc('reserve_ai_assistant_message', {
      p_user_id: couple.a.id, p_conversation_id: conversationId, p_content: 'direct',
    })
    expect(result.error).not.toBeNull()
  })
  it('rejects free and expired plans', async () => {
    await setPlan('free')
    expect(await reserve(conversationId)).toMatchObject({ data: 'PLAN_REQUIRED', error: null })
    await setPlan('plus', true)
    expect(await reserve(conversationId)).toMatchObject({ data: 'PLAN_REQUIRED', error: null })
  })
  it('rejects requests on behalf of the partner', async () => {
    await setPlan('plus')
    expect(await reserve(conversationId, couple.b.id)).toMatchObject({ data: 'FORBIDDEN', error: null })
  })
  it('atomically enforces Plus trial quota across concurrent conversations', async () => {
    await setPlan('plus', false, true)
    const other = await conversation()
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => reserve(i % 2 ? other : conversationId)))
    expect(results.every(r => r.error === null)).toBe(true)
    expect(results.filter(r => r.data === 'OK')).toHaveLength(5)
    expect(results.filter(r => r.data === 'DAILY_LIMIT_REACHED')).toHaveLength(3)
    expect(await couple.a.client.rpc('get_ai_assistant_messages_sent_today')).toMatchObject({ data: 5, error: null })
    expect(await couple.b.client.rpc('get_ai_assistant_messages_sent_today')).toMatchObject({ data: 0, error: null })
  })
  it('keeps consumed usage after deleting a conversation and permits upgrade to Pro', async () => {
    const deleted = await couple.a.client.from('ai_assistant_conversations').delete().eq('id', conversationId)
    expect(deleted.error).toBeNull()
    conversationId = await conversation()
    expect(await reserve(conversationId)).toMatchObject({ data: 'DAILY_LIMIT_REACHED', error: null })
    await setPlan('pro')
    const results = await Promise.all(Array.from({ length: 17 }, () => reserve(conversationId)))
    expect(results.every(r => r.error === null)).toBe(true)
    expect(results.filter(r => r.data === 'OK')).toHaveLength(15)
    expect(results.filter(r => r.data === 'DAILY_LIMIT_REACHED')).toHaveLength(2)
    expect(await couple.a.client.rpc('get_ai_assistant_messages_sent_today')).toMatchObject({ data: 20, error: null })
  })
})
