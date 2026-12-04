import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, createTestUser, type TestCouple, type TestUser } from '../helpers/integration'

// Opt-in: start `supabase functions serve` in another terminal first.
const enabled = process.env.DUONEAR_TEST_EDGE === '1'
const admin = adminClient()
let couple: TestCouple
let outsider: TestUser
let conversationId: string
let debateId: string
const base = 'http://127.0.0.1:54321/functions/v1'
async function invoke(name: string, body: object, user?: TestUser) {
  const token = user ? (await user.client.auth.getSession()).data.session?.access_token : undefined
  return fetch(`${base}/${name}`, {
    method: 'POST', headers: {
      'Content-Type': 'application/json',
      apikey: process.env.SUPABASE_TEST_ANON_KEY!,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }, body: JSON.stringify(body),
  })
}
describe.skipIf(!enabled)('Local AI Edge Function authorization (no provider calls)', () => {
  beforeAll(async () => {
    couple = await createTestCouple(admin)
    outsider = await createTestUser(admin, 'edgeoutside')
    const c = await couple.a.client.from('ai_assistant_conversations').insert({ user_id: couple.a.id, relationship_id: couple.relationshipId }).select('id').single()
    if (c.error) throw c.error
    conversationId = c.data.id
    const d = await couple.a.client.from('debates').insert({ relationship_id: couple.relationshipId, created_by: couple.a.id, title: 'Synthetic empty debate' }).select('id').single()
    if (d.error) throw d.error
    debateId = d.data.id
  })
  afterAll(async () => {
    await cleanupCouple(admin, couple)
    if (outsider) await admin.auth.admin.deleteUser(outsider.id)
  })
  it('rejects unauthenticated AI Assistant and Debate requests', async () => {
    expect((await invoke('ai-assistant-chat', { conversationId, userMessage: 'test' })).status).toBe(401)
    expect((await invoke('analyze-debate', { debateId })).status).toBe(401)
  })
  it('rejects partner and outsider from private Assistant conversation', async () => {
    for (const user of [couple.b, outsider]) {
      expect((await invoke('ai-assistant-chat', { conversationId, userMessage: 'test', locale: 'en' }, user)).status).toBe(404)
    }
  })
  it('rejects outsider from debate and admits partner to empty-room validation', async () => {
    expect((await invoke('analyze-debate', { debateId, locale: 'en' }, outsider)).status).toBe(404)
    const response = await invoke('analyze-debate', { debateId, locale: 'id' }, couple.b)
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'No messages to analyze' })
  })
  it('rejects Free AI Assistant owner before provider invocation', async () => {
    const plan = await admin.from('subscription_plans').select('id').eq('plan_type', 'free').single()
    if (plan.error) throw plan.error
    const result = await admin.from('subscriptions').update({ plan_id: plan.data.id, status: 'active', current_period_end: null, trial_ends_at: null }).eq('relationship_id', couple.relationshipId)
    if (result.error) throw result.error
    const response = await invoke('ai-assistant-chat', { conversationId, userMessage: 'test', locale: 'en' }, couple.a)
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: 'PLAN_REQUIRED' })
    const check = await admin.from('ai_assistant_messages').select('id').eq('conversation_id', conversationId)
    expect(check.error).toBeNull(); expect(check.data).toEqual([])
  })
})
