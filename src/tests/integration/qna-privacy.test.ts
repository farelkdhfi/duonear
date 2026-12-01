import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  adminClient,
  cleanupCouple,
  createTestCouple,
  integrationReady,
  type TestCouple,
} from '../helpers/integration'
import type { QnaHistoryItem } from '@/features/qna/types'

describe.skipIf(!integrationReady)('Q&A: privasi dan siklus sesi (database)', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let sessionId: string

  beforeAll(async () => {
    admin = adminClient()
    couple = await createTestCouple(admin)

    const { count } = await admin
      .from('qna_questions')
      .select('*', { count: 'exact', head: true })
      .eq('category', 'love_and_us')

    if (!count) {
      await admin.from('qna_questions').insert(
        Array.from({ length: 5 }, (_, i) => ({
          category: 'love_and_us',
          question_text: `IT pertanyaan ${i}`,
        })),
      )
    }
  })

  afterAll(async () => {
    await cleanupCouple(admin, couple)
  })

  it('A memulai sesi dari pertanyaan acak kategori yang dipilih', async () => {
    const q = await couple.a.client.rpc('get_random_qna_question', { p_category: 'love_and_us' })
    expect(q.error).toBeNull()
    expect(q.data.category).toBe('love_and_us')

    const s = await couple.a.client.rpc('start_qna_session', { p_question_id: q.data.id })
    expect(s.error).toBeNull()
    sessionId = s.data.id
    expect(s.data.status).toBe('pending')
  })

  it('hanya boleh ada satu sesi pending per relationship', async () => {
    const q = await couple.b.client.rpc('get_random_qna_question', { p_category: 'love_and_us' })
    // get_random menolak karena sesi pending masih ada
    expect(q.error?.message).toMatch(/masih menunggu/i)
  })

  it('reroll berhasil selama belum ada jawaban', async () => {
    const { data: before } = await couple.a.client.rpc('get_active_qna_session')
    const r = await couple.a.client.rpc('reroll_qna_question', { p_session_id: sessionId })
    expect(r.error).toBeNull()

    const { data: after } = await couple.a.client.rpc('get_active_qna_session')
    expect(after[0].question_id).not.toBe(before[0].question_id)
  })

  it('A menjawab: A melihat jawabannya sendiri, B tahu partner sudah menjawab tapi TIDAK melihat isinya', async () => {
    const submit = await couple.a.client.rpc('submit_qna_answer', {
      p_session_id: sessionId,
      p_answer_text: 'jawaban rahasia A',
    })
    expect(submit.error).toBeNull()
    expect(submit.data.status).toBe('pending')

    const { data: asA } = await couple.a.client.rpc('get_active_qna_session')
    expect(asA[0].my_answer).toBe('jawaban rahasia A')
    expect(asA[0].partner_has_answered).toBe(false)

    const { data: asB } = await couple.b.client.rpc('get_active_qna_session')
    expect(asB[0].partner_has_answered).toBe(true)
    expect(asB[0].my_answer).toBeNull()
    expect(JSON.stringify(asB[0])).not.toContain('jawaban rahasia A')
  })

  it('detail sesi pending tidak membocorkan jawaban siapa pun', async () => {
    const { data } = await couple.b.client.rpc('get_qna_session_detail', { p_session_id: sessionId })
    expect(data[0].status).toBe('pending')
    expect(data[0].answer_a_text).toBeNull()
    expect(data[0].answer_b_text).toBeNull()
  })

  it('reroll ditolak setelah ada yang menjawab', async () => {
    const r = await couple.b.client.rpc('reroll_qna_question', { p_session_id: sessionId })
    expect(r.error?.message).toMatch(/sudah ada jawaban/i)
  })

  it('B menjawab: sesi selesai dan kedua jawaban terbuka untuk keduanya', async () => {
    const submit = await couple.b.client.rpc('submit_qna_answer', {
      p_session_id: sessionId,
      p_answer_text: 'jawaban B',
    })
    expect(submit.error).toBeNull()
    expect(submit.data.status).toBe('completed')

    for (const user of [couple.a, couple.b]) {
      const { data } = await user.client.rpc('get_qna_session_detail', { p_session_id: sessionId })
      const texts = [data[0].answer_a_text, data[0].answer_b_text]
      expect(texts).toContain('jawaban rahasia A')
      expect(texts).toContain('jawaban B')
    }
  })

  it('sesi selesai tidak muncul lagi sebagai sesi aktif dan masuk riwayat', async () => {
    const { data: active } = await couple.a.client.rpc('get_active_qna_session')
    expect(active).toEqual([])

    const { data: history } = await couple.a.client.rpc('get_qna_history', { p_limit: 20, p_offset: 0 })
    expect(
      history.map((h: QnaHistoryItem) => h.session_id),
    ).toContain(sessionId)
  })

  it('jawaban kosong ditolak dan sesi yang sudah selesai tidak bisa dijawab lagi', async () => {
    const empty = await couple.a.client.rpc('submit_qna_answer', {
      p_session_id: sessionId,
      p_answer_text: '   ',
    })
    expect(empty.error).not.toBeNull()

    const again = await couple.a.client.rpc('submit_qna_answer', {
      p_session_id: sessionId,
      p_answer_text: 'ubah jawaban',
    })
    expect(again.error?.message).toMatch(/sudah selesai/i)
  })

  it('pertanyaan yang sudah ada di riwayat tidak keluar lagi', async () => {
    const { data: detail } = await couple.a.client.rpc('get_qna_session_detail', { p_session_id: sessionId })
    const answered = detail[0].question_text

    for (let i = 0; i < 5; i++) {
      const q = await couple.a.client.rpc('get_random_qna_question', { p_category: 'love_and_us' })
      if (q.error) break // kategori habis juga hasil yang valid
      expect(q.data.question_text).not.toBe(answered)
    }
  })

  it('pasangan yang bukan member tidak bisa membuka sesi orang lain', async () => {
    const outsider = await (await import('../helpers/integration')).createTestUser(admin, 'outsider')
    try {
      const { data } = await outsider.client.rpc('get_qna_session_detail', { p_session_id: sessionId })
      expect(data ?? []).toEqual([])
    } finally {
      await admin.auth.admin.deleteUser(outsider.id)
    }
  })
})
