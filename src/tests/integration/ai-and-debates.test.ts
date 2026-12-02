import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, createTestUser, type TestCouple, type TestUser } from '../helpers/integration'
const admin = adminClient()
let couple: TestCouple
let outsider: TestUser
let conversationId: string
let debateId: string
let messageId: string
beforeAll(async () => {
  couple = await createTestCouple(admin)
  outsider = await createTestUser(admin, 'outside')
  const conversation = await couple.a.client.from('ai_assistant_conversations').insert({ user_id: couple.a.id, relationship_id: couple.relationshipId }).select('id').single()
  if (conversation.error) throw conversation.error
  conversationId = conversation.data.id
  const message = await admin.from('ai_assistant_messages').insert({ conversation_id: conversationId, role: 'assistant', content: 'Synthetic test message' }).select('id').single()
  if (message.error) throw message.error
  messageId = message.data.id
  const debate = await couple.a.client.from('debates').insert({ relationship_id: couple.relationshipId, created_by: couple.a.id, title: 'Synthetic topic' }).select('id').single()
  if (debate.error) throw debate.error
  debateId = debate.data.id
})
afterAll(async () => {
  if (conversationId) await admin.from('ai_assistant_conversations').delete().eq('id', conversationId)
  if (debateId) await admin.from('debates').delete().eq('id', debateId)
  await cleanupCouple(admin, couple)
  if (outsider) await admin.auth.admin.deleteUser(outsider.id)
})
describe('AI and debate database isolation', () => {
  it('owner can read conversation and message', async () => {
    const c = await couple.a.client.from('ai_assistant_conversations').select('id').eq('id', conversationId)
    const m = await couple.a.client.from('ai_assistant_messages').select('id').eq('id', messageId)
    expect(c.error).toBeNull(); expect(c.data).toEqual([{ id: conversationId }]); expect(m.error).toBeNull(); expect(m.data).toEqual([{ id: messageId }])
  })
  it('partner and outsider cannot read private AI conversation or message', async () => {
    for (const user of [couple.b, outsider]) {
      const c = await user.client.from('ai_assistant_conversations').select('id').eq('id', conversationId)
      const m = await user.client.from('ai_assistant_messages').select('id').eq('id', messageId)
      expect(c.error).toBeNull(); expect(c.data).toEqual([]); expect(m.error).toBeNull(); expect(m.data).toEqual([])
    }
  })
  it('partner cannot delete private conversation', async () => {
    const result = await couple.b.client.from('ai_assistant_conversations').delete().eq('id', conversationId).select('id')
    expect(result.error).toBeNull(); expect(result.data).toEqual([])
    const check = await admin.from('ai_assistant_conversations').select('id').eq('id', conversationId).single()
    expect(check.error).toBeNull(); expect(check.data?.id).toBe(conversationId)
  })
  it('partner can read debate but outsider cannot', async () => {
    const a = await couple.b.client.from('debates').select('id').eq('id', debateId)
    const b = await outsider.client.from('debates').select('id').eq('id', debateId)
    expect(a.error).toBeNull(); expect(a.data).toEqual([{ id: debateId }]); expect(b.error).toBeNull(); expect(b.data).toEqual([])
  })
  it('partner can send own debate message and outsider cannot read it', async () => {
    const msg = await couple.b.client.from('debate_messages').insert({ debate_id: debateId, sender_id: couple.b.id, role: 'user', content: 'Synthetic reply' }).select('id').single()
    expect(msg.error).toBeNull(); expect(msg.data?.id).toBeTruthy()
    const read = await outsider.client.from('debate_messages').select('id').eq('debate_id', debateId)
    expect(read.error).toBeNull(); expect(read.data).toEqual([])
  })
  it('rejects impersonation and AI role spoofing', async () => {
    const impersonate = await couple.b.client.from('debate_messages').insert({ debate_id: debateId, sender_id: couple.a.id, role: 'user', content: 'spoof' })
    const ai = await couple.b.client.from('debate_messages').insert({ debate_id: debateId, sender_id: couple.b.id, role: 'ai', content: 'spoof' })
    expect(impersonate.error).not.toBeNull(); expect(ai.error).not.toBeNull()
  })
  it('outsider cannot send message into debate', async () => {
    const result = await outsider.client.from('debate_messages').insert({ debate_id: debateId, sender_id: outsider.id, role: 'user', content: 'outside' })
    expect(result.error).not.toBeNull()
  })
  it('rejects AI conversation linked to an unrelated relationship', async () => {
    const { data, error } = await outsider.client
      .from('ai_assistant_conversations')
      .insert({
        user_id: outsider.id,
        relationship_id: couple.relationshipId,
      })
      .select('id')
      .single()

    if (data?.id) {
      const cleanup = await admin
        .from('ai_assistant_conversations')
        .delete()
        .eq('id', data.id)

      expect(cleanup.error).toBeNull()
    }

    expect(error?.code).toBe('42501')
  })

  it('rejects debate creation with an impersonated creator', async () => {
    const { data, error } = await couple.b.client
      .from('debates')
      .insert({
        relationship_id: couple.relationshipId,
        created_by: couple.a.id,
        title: 'Synthetic creator authorization test',
      })
      .select('id')
      .single()

    if (data?.id) {
      const cleanup = await admin
        .from('debates')
        .delete()
        .eq('id', data.id)

      expect(cleanup.error).toBeNull()
    }

    expect(error?.code).toBe('42501')
  })

  it('rejects modification of debate creator identity', async () => {
    const { error } = await couple.b.client
      .from('debates')
      .update({
        created_by: couple.b.id,
      })
      .eq('id', debateId)

    const current = await admin
      .from('debates')
      .select('created_by')
      .eq('id', debateId)
      .single()

    expect(current.error).toBeNull()

    // Restore fixture if the unauthorized update succeeded.
    if (current.data?.created_by !== couple.a.id) {
      const restored = await admin
        .from('debates')
        .update({ created_by: couple.a.id })
        .eq('id', debateId)

      expect(restored.error).toBeNull()
    }

    expect(error?.code).toBe('42501')
    expect(current.data?.created_by).toBe(couple.a.id)
  })
})
