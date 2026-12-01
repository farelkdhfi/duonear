import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  adminClient,
  cleanupCouple,
  createTestCouple,
  integrationReady,
  type TestCouple,
} from '../helpers/integration'
import type { DrawChoice } from '@/features/draw-guess/types'

describe.skipIf(!integrationReady)('Draw & Guess (database)', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let sessionId: string

  // state yang diteruskan antar test (urutan penting)
  let roundId: string
  let drawer: TestCouple['a']
  let guesser: TestCouple['a']
  let secret: string
  let solvedWordId: string

  const current = async (user: TestCouple['a']) => {
    const { data, error } = await user.client.rpc('get_current_draw_round')
    expect(error).toBeNull()
    return data[0]
  }

  const chemistry = async () => {
    const { data } = await couple.a.client.rpc('get_draw_chemistry')
    return data[0]
  }

  beforeAll(async () => {
    admin = adminClient()
    couple = await createTestCouple(admin)

    const { count, error: countError } = await admin
      .from('draw_words')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    if (countError) {
      throw new Error(
        `Gagal memeriksa draw_words: ${countError.message}`,
      )
    }

    if ((count ?? 0) < 12) {
      throw new Error(
        'Draw & Guess membutuhkan minimal 12 kata aktif. ' +
        'Pastikan supabase/seed.sql sudah diterapkan.',
      )
    }

  })

  afterAll(async () => {
    await cleanupCouple(admin, couple)
  })

  it('sesi tidak bisa dimulai tanpa pasangan', async () => {
    const solo = await (await import('../helpers/integration')).createTestUser(admin, 'solo')
    const { data: rel } = await solo.client.rpc('create_relationship', { p_relationship_name: 'IT solo' })
    try {
      const { error } = await solo.client.rpc('start_draw_session')
      expect(error?.message).toMatch(/PARTNER_REQUIRED/)
    } finally {
      await admin.from('relationships').delete().eq('id', rel.id)
      await admin.auth.admin.deleteUser(solo.id)
    }
  })

  it('pemanggil start_draw_session menjadi penggambar ronde 1; memanggil dua kali tidak membuat sesi ganda', async () => {
    const first = await couple.a.client.rpc('start_draw_session')
    expect(first.error).toBeNull()
    sessionId = first.data[0].session_id

    const second = await couple.b.client.rpc('start_draw_session')
    expect(second.data[0].session_id).toBe(sessionId)

    const round = await current(couple.a)
    expect(round.round_number).toBe(1)
    expect(round.status).toBe('choosing')
    expect(round.is_drawer).toBe(true)
    roundId = round.round_id
    drawer = couple.a
    guesser = couple.b
  })

  it('hanya penggambar yang bisa melihat pilihan kata', async () => {
    const other = await guesser.client.rpc('get_draw_choices', { p_round_id: roundId })
    expect(other.error?.message).toMatch(/only the drawer/i)
  })

  it('penggambar mendapat 3 kata berbeda', async () => {
    const { data, error } = await drawer.client.rpc('get_draw_choices', { p_round_id: roundId })
    expect(error).toBeNull()
    expect(data).toHaveLength(3)
    expect(new Set(data.map((c: DrawChoice) => c.word_id)).size).toBe(3)
    expect(data.map((c: DrawChoice) => c.difficulty).length).toBe(3)
  })

  it('kata di luar 3 pilihan ditolak', async () => {
    const { data: outside } = await admin.from('draw_words').select('id').limit(50)
    const { data: choices } = await drawer.client.rpc('get_draw_choices', { p_round_id: roundId })
    const allowed = new Set(choices.map((c: DrawChoice) => c.word_id))
    const notAllowed = outside!.find((w) => !allowed.has(w.id))

    const { error } = await drawer.client.rpc('choose_draw_word', {
      p_round_id: roundId,
      p_word_id: notAllowed!.id,
    })
    expect(error?.message).toMatch(/invalid word/i)
  })

  it('memilih kata memulai timer 60 detik dan kata rahasia hanya terlihat oleh penggambar', async () => {
    const { data: choices } = await drawer.client.rpc('get_draw_choices', { p_round_id: roundId })
    solvedWordId = choices[0].word_id
    secret = choices[0].word

    const { error } = await drawer.client.rpc('choose_draw_word', {
      p_round_id: roundId,
      p_word_id: solvedWordId,
    })
    expect(error).toBeNull()

    const asDrawer = await current(drawer)
    expect(asDrawer.status).toBe('drawing')
    expect(asDrawer.secret_word).toBe(secret)

    const asGuesser = await current(guesser)
    expect(asGuesser.secret_word).toBeNull()
    expect(JSON.stringify(asGuesser)).not.toContain(secret)

    const seconds =
      (Date.parse(asDrawer.ends_at) - Date.parse(asDrawer.started_at)) / 1000
    expect(seconds).toBe(60)
  })

  it('pilihan kata tidak bisa dibuka lagi setelah memilih', async () => {
    const { error } = await drawer.client.rpc('get_draw_choices', { p_round_id: roundId })
    expect(error?.message).toMatch(/already chosen/i)
  })

  it('clue: penebak melihat pola dengan huruf pertama terbuka, tanpa kata utuh; penggambar tidak dapat clue', async () => {
    const { data, error } = await guesser.client.rpc('get_draw_clue', { p_round_id: roundId })
    expect(error).toBeNull()

    const clue = data[0]
    expect(clue.pattern).toHaveLength(secret.length)
    expect(clue.pattern[0].toLowerCase()).toBe(secret[0].toLowerCase())
    expect(clue.pattern.toLowerCase()).not.toBe(secret.toLowerCase())
    expect(clue.hint_level).toBeGreaterThanOrEqual(1)

    // spasi dipertahankan di posisi yang sama
    secret.split('').forEach((ch, i) => {
      if (ch === ' ') expect(clue.pattern[i]).toBe(' ')
    })

    const asDrawer = await drawer.client.rpc('get_draw_clue', { p_round_id: roundId })
    expect(asDrawer.error?.message).toMatch(/drawer does not get clues/i)
  })

  it('clue kedua terbuka setelah 30 detik, posisinya stabil, dan tetap bukan kata utuh', async () => {
    // geser waktu mulai 31 detik ke belakang (mensimulasikan 31 detik berlalu)
    await admin
      .from('draw_rounds')
      .update({
        started_at: new Date(Date.now() - 31_000).toISOString(),
        ends_at: new Date(Date.now() + 29_000).toISOString(),
      })
      .eq('id', roundId)

    const first = (await guesser.client.rpc('get_draw_clue', { p_round_id: roundId })).data[0]
    const again = (await guesser.client.rpc('get_draw_clue', { p_round_id: roundId })).data[0]

    const revealed = (pattern: string): number =>
      (pattern.match(/[\p{L}\p{N}]/gu) ?? []).length
    const alnum = secret.replace(/[^a-z0-9]/gi, '').length

    if (alnum >= 4) {
      expect(first.hint_level).toBe(2)
      expect(revealed(first.pattern)).toBe(2)
    }
    expect(first.pattern).toBe(again.pattern) // posisi huruf stabil antar panggilan
    expect(first.pattern.toLowerCase()).not.toBe(secret.toLowerCase())
  })

  it('penggambar tidak boleh menebak', async () => {
    const { error } = await drawer.client.rpc('submit_draw_guess', { p_round_id: roundId, p_guess: secret })
    expect(error?.message).toMatch(/drawer cannot guess/i)
  })

  it('tebakan kosong ditolak', async () => {
    const { error } = await guesser.client.rpc('submit_draw_guess', { p_round_id: roundId, p_guess: '   ' })
    expect(error).not.toBeNull()
  })

  it('tebakan salah mengembalikan "wrong" tanpa mengubah Chemistry', async () => {
    const before = await chemistry()
    const { data } = await guesser.client.rpc('submit_draw_guess', {
      p_round_id: roundId,
      p_guess: 'jawaban-yang-pasti-salah',
    })
    expect(data).toBe('wrong')
    expect((await chemistry()).total_points).toBe(before.total_points)
  })

  it('tebakan benar: tidak peka huruf besar/kecil dan spasi tepi, memberi +20 Chemistry', async () => {
    const before = await chemistry()

    const { data } = await guesser.client.rpc('submit_draw_guess', {
      p_round_id: roundId,
      p_guess: `   ${secret.toUpperCase()}  `,
    })
    expect(data).toBe('correct')

    const after = await chemistry()
    expect(Number(after.total_points)).toBe(Number(before.total_points) + 20)
    expect(after.correct_count).toBe(before.correct_count + 1)

    const round = await current(guesser)
    expect(round.status).toBe('guessed')
    expect(round.guessed_by).toBe(guesser.id)
    expect(round.secret_word).toBe(secret) // kata dibuka setelah ronde selesai
  })

  it('tebakan benar kedua pada ronde yang sama tidak memberi poin ganda', async () => {
    const before = await chemistry()
    const { data } = await guesser.client.rpc('submit_draw_guess', { p_round_id: roundId, p_guess: secret })
    expect(data).toBe('closed')
    expect((await chemistry()).total_points).toBe(before.total_points)
  })

  it('kata yang berhasil ditebak tercatat permanen untuk relationship', async () => {
    const { data } = await admin
      .from('draw_solved_words')
      .select('word_id')
      .eq('relationship_id', couple.relationshipId)
    expect(data!.map((r) => r.word_id)).toContain(solvedWordId)
  })

  it('ronde berikutnya: giliran bertukar dan kata yang sudah ditebak tidak muncul lagi', async () => {
    const next = await drawer.client.rpc('next_draw_round', { p_session_id: sessionId })
    expect(next.error).toBeNull()

    // idempotent: pasangan menekan tombol yang sama
    const dup = await guesser.client.rpc('next_draw_round', { p_session_id: sessionId })
    expect(dup.data[0].round_id).toBe(next.data[0].round_id)

    const round = await current(guesser)
    expect(round.round_number).toBe(2)
    expect(round.is_drawer).toBe(true) // giliran bertukar ke B

    const { data: choices } = await guesser.client.rpc('get_draw_choices', {
      p_round_id: round.round_id,
    })
    expect(choices.map((c: DrawChoice) => c.word_id)).not.toContain(solvedWordId)

    // simpan state untuk test timeout
    roundId = round.round_id
      ;[drawer, guesser] = [guesser, drawer]
    secret = choices[0].word
    solvedWordId = choices[0].word_id
    await drawer.client.rpc('choose_draw_word', { p_round_id: roundId, p_word_id: solvedWordId })
  })

  it('waktu habis: ronde timeout tanpa poin, dan kata BOLEH muncul lagi', async () => {
    await admin
      .from('draw_rounds')
      .update({ ends_at: new Date(Date.now() - 1000).toISOString() })
      .eq('id', roundId)

    const before = await chemistry()
    const { data } = await guesser.client.rpc('submit_draw_guess', { p_round_id: roundId, p_guess: secret })
    expect(data).toBe('timeout')
    expect((await chemistry()).total_points).toBe(before.total_points)

    const { data: solved } = await admin
      .from('draw_solved_words')
      .select('word_id')
      .eq('relationship_id', couple.relationshipId)
    expect(solved!.map((r) => r.word_id)).not.toContain(solvedWordId)

    const round = await current(guesser)
    expect(round.status).toBe('timeout')
    expect(round.secret_word).toBe(secret)
  })

  it('mengakhiri sesi mengembalikan kedua pemain ke lobby', async () => {
    const { error } = await couple.a.client.rpc('end_draw_session')
    expect(error).toBeNull()

    expect(await current(couple.a)).toBeUndefined()
    expect(await current(couple.b)).toBeUndefined()
  })

  it('Chemistry tidak berkurang setelah sesi berakhir (skor permanen)', async () => {
    expect(Number((await chemistry()).total_points)).toBe(20)
  })

  it('user biasa tidak bisa membaca tabel draw_words', async () => {
    const { data } = await couple.a.client.from('draw_words').select('word').limit(5)
    expect(data ?? []).toEqual([])
  })
})
