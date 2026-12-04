import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, integrationReady, type TestCouple } from '../helpers/integration'

const source = { category: 'love_and_us', question_text: 'IT bilingual: Apa kenangan favoritmu?', question_text_en: 'IT bilingual: What is your favorite memory?' }

describe.skipIf(!integrationReady)('Q&A bilingual RPCs', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let outsider: TestCouple
  let questionId: string
  let untranslatedId: string
  let sessionId: string

  beforeAll(async () => {
    admin = adminClient()
    couple = await createTestCouple(admin)
    outsider = await createTestCouple(admin)
    const q = await admin.from('qna_questions').insert([source, { ...source, question_text: 'IT untranslated', question_text_en: null }]).select('id,question_text')
    if (q.error || !q.data) throw new Error(q.error?.message ?? 'No test questions')
    questionId = q.data.find(r => r.question_text === source.question_text)!.id
    untranslatedId = q.data.find(r => r.question_text === 'IT untranslated')!.id
  })

  afterAll(async () => {
    await cleanupCouple(admin, couple)
    await cleanupCouple(admin, outsider)
    const ids = [questionId, untranslatedId].filter(Boolean)
    if (ids.length) await admin.from('qna_questions').delete().in('id', ids)
  })

  it('returns both languages for the same session and preserves legacy RPC compatibility', async () => {
    const start = await couple.a.client.rpc('start_qna_session', { p_question_id: questionId })
    expect(start.error).toBeNull()
    sessionId = start.data.id
    for (const member of [couple.a, couple.b]) {
      const active = await member.client.rpc('get_active_qna_session_bilingual')
      expect(active.error).toBeNull()
      expect(active.data[0]).toMatchObject({ session_id: sessionId, question_id: questionId, question_text: source.question_text, question_text_en: source.question_text_en })
      const old = await member.client.rpc('get_active_qna_session')
      expect(old.error).toBeNull()
      expect(old.data[0].question_text).toBe(source.question_text)
    }
  })

  it('does not expose pending answers or cross-relationship data', async () => {
    const answer = await couple.a.client.rpc('submit_qna_answer', { p_session_id: sessionId, p_answer_text: 'Jawaban pribadi A' })
    expect(answer.error).toBeNull()
    const active = await couple.b.client.rpc('get_active_qna_session_bilingual')
    expect(active.error).toBeNull()
    expect(active.data[0].partner_has_answered).toBe(true)
    expect(active.data[0].my_answer).toBeNull()
    expect(JSON.stringify(active.data)).not.toContain('Jawaban pribadi A')
    const detail = await couple.b.client.rpc('get_qna_session_detail_bilingual', { p_session_id: sessionId })
    expect(detail.error).toBeNull()
    expect(detail.data[0]).toMatchObject({ question_text_en: source.question_text_en, answer_a_text: null, answer_b_text: null })
    const other = await outsider.a.client.rpc('get_qna_session_detail_bilingual', { p_session_id: sessionId })
    expect(other.error).toBeNull()
    expect(other.data).toEqual([])
  })

  it('returns translations in completed history and reveal without translating the answers', async () => {
    const answer = await couple.b.client.rpc('submit_qna_answer', { p_session_id: sessionId, p_answer_text: 'My original answer B' })
    expect(answer.error).toBeNull()
    for (const member of [couple.a, couple.b]) {
      const detail = await member.client.rpc('get_qna_session_detail_bilingual', { p_session_id: sessionId })
      expect(detail.error).toBeNull()
      expect(detail.data[0]).toMatchObject({ status: 'completed', question_text: source.question_text, question_text_en: source.question_text_en })
      expect([detail.data[0].answer_a_text, detail.data[0].answer_b_text]).toEqual(expect.arrayContaining(['Jawaban pribadi A', 'My original answer B']))
      const history = await member.client.rpc('get_qna_history_bilingual', { p_limit: 20, p_offset: 0 })
      expect(history.error).toBeNull()
      expect(history.data).toEqual(expect.arrayContaining([expect.objectContaining({ session_id: sessionId, question_text_en: source.question_text_en })]))
    }
    const other = await outsider.a.client.rpc('get_qna_history_bilingual', { p_limit: 20, p_offset: 0 })
    expect(other.error).toBeNull()
    expect(other.data).toEqual([])
  })

  it('returns nullable translations and reflects the real question ID after a reroll', async () => {
    const start = await couple.a.client.rpc('start_qna_session', { p_question_id: untranslatedId })
    expect(start.error).toBeNull()
    const before = await couple.a.client.rpc('get_active_qna_session_bilingual')
    expect(before.error).toBeNull()
    expect(before.data[0]).toMatchObject({ question_id: untranslatedId, question_text: 'IT untranslated', question_text_en: null })
    // Add another eligible question if the local database has no seeded bank.
    const extra = await admin.from('qna_questions').insert({ ...source, question_text: 'IT reroll', question_text_en: 'IT reroll English' }).select('id').single()
    expect(extra.error).toBeNull()
    try {
      const reroll = await couple.b.client.rpc('reroll_qna_question', { p_session_id: start.data.id })
      expect(reroll.error).toBeNull()
      const after = await couple.a.client.rpc('get_active_qna_session_bilingual')
      expect(after.error).toBeNull()
      expect(after.data[0].question_id).not.toBe(untranslatedId)
      const expected = await admin.from('qna_questions').select('question_text,question_text_en').eq('id', after.data[0].question_id).single()
      expect(expected.error).toBeNull()
      expect(after.data[0]).toMatchObject(expected.data!)
    } finally {
      await admin.from('qna_sessions').delete().eq('id', start.data.id)
      await admin.from('qna_questions').delete().eq('id', extra.data!.id)
    }
  })
})
