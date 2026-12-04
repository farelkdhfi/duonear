import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, integrationReady, type TestCouple } from '../helpers/integration'

// Test only against the local Supabase database. Use the existing seeded word bank.
describe.skipIf(!integrationReady)('Draw & Guess localization (database)', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let roundId: string
  let wordId: string
  let indonesian: string
  let english: string

  beforeAll(async () => {
    admin = adminClient()
    couple = await createTestCouple(admin)
    const started = await couple.a.client.rpc('start_draw_session')
    expect(started.error).toBeNull()
    const round = await couple.a.client.rpc('get_current_draw_round')
    expect(round.error).toBeNull()
    roundId = round.data[0].round_id
    const choices = await couple.a.client.rpc('get_draw_choices', {p_round_id:roundId})
    expect(choices.error).toBeNull()
    const localized = await couple.a.client.rpc('get_draw_choices_localized', {p_round_id:roundId,p_locale:'en'})
    expect(localized.error).toBeNull()
    const choice = choices.data.find((c: {word_id:string,word:string}) => localized.data.some((e: {word_id:string,word:string}) => e.word_id === c.word_id && e.word !== c.word))
    expect(choice).toBeDefined()
    wordId = choice.word_id
    indonesian = choice.word
    english = localized.data.find((e: {word_id:string}) => e.word_id === wordId).word
  })

  afterAll(async () => { if (couple) await cleanupCouple(admin, couple) })

  it('returns the same choices in both locales and hides choices from the guesser', async () => {
    const id = await couple.a.client.rpc('get_draw_choices_localized',{p_round_id:roundId,p_locale:'id'})
    const en = await couple.a.client.rpc('get_draw_choices_localized',{p_round_id:roundId,p_locale:'en'})
    expect(id.error).toBeNull(); expect(en.error).toBeNull()
    expect(id.data.map((w: {word_id:string})=>w.word_id).sort()).toEqual(en.data.map((w: {word_id:string})=>w.word_id).sort())
    expect(en.data.find((w: {word_id:string})=>w.word_id===wordId).word).toBe(english)
    const denied = await couple.b.client.rpc('get_draw_choices_localized',{p_round_id:roundId,p_locale:'en'})
    expect(denied.error).not.toBeNull()
  })

  it('hides answer and choice IDs in the raw round table while allowing safe metadata', async () => {
    const safe = await couple.b.client.from('draw_rounds').select('id,status,relationship_id').eq('id',roundId).single()
    expect(safe.error).toBeNull(); expect(safe.data?.id).toBe(roundId)
    const unsafe = await couple.b.client.from('draw_rounds').select('word_id,choice_word_ids').eq('id',roundId)
    expect(unsafe.error).not.toBeNull()
    const bank = await couple.b.client.from('draw_words').select('word,word_en').limit(1)
    expect(bank.data ?? []).toEqual([])
  })

  it('localizes the drawer secret but returns no secret to the guesser in either language', async () => {
    const chosen = await couple.a.client.rpc('choose_draw_word',{p_round_id:roundId,p_word_id:wordId})
    expect(chosen.error).toBeNull()
    for (const [locale, word] of [['id',indonesian],['en',english]]) {
      const drawer = await couple.a.client.rpc('get_current_draw_round_localized',{p_locale:locale})
      const guesser = await couple.b.client.rpc('get_current_draw_round_localized',{p_locale:locale})
      expect(drawer.error).toBeNull(); expect(guesser.error).toBeNull()
      expect(drawer.data[0].secret_word).toBe(word)
      expect(guesser.data[0].secret_word).toBeNull()
      expect(drawer.data[0].round_id).toBe(roundId)
      expect(guesser.data[0].ends_at).toBe(drawer.data[0].ends_at)
    }
  })

  it('generates masked clues for both languages and does not reveal the full word', async () => {
    for (const [locale, word] of [['id',indonesian],['en',english]]) {
      const clue = await couple.b.client.rpc('get_draw_clue_localized',{p_round_id:roundId,p_locale:locale})
      expect(clue.error).toBeNull()
      expect(clue.data[0].pattern).toHaveLength(word.length)
      expect(clue.data[0].pattern).not.toBe(word.toLowerCase())
      expect(clue.data[0].pattern).toContain('_')
    }
    const denied = await couple.a.client.rpc('get_draw_clue_localized',{p_round_id:roundId,p_locale:'en'})
    expect(denied.error).not.toBeNull()
  })

  it('accepts an English answer, awards points only once, and reveals localized results', async () => {
    const wrong = await couple.b.client.rpc('submit_draw_guess',{p_round_id:roundId,p_guess:'definitely-not-the-answer-123'})
    expect(wrong.error).toBeNull(); expect(wrong.data).toBe('wrong')
    const before = await couple.a.client.rpc('get_draw_chemistry')
    expect(before.error).toBeNull()
    const guessed = await couple.b.client.rpc('submit_draw_guess',{p_round_id:roundId,p_guess:`  ${english.toUpperCase()}  `})
    expect(guessed.error).toBeNull(); expect(guessed.data).toBe('correct')
    const repeated = await couple.b.client.rpc('submit_draw_guess',{p_round_id:roundId,p_guess:indonesian})
    expect(repeated.error).toBeNull(); expect(repeated.data).toBe('closed')
    const after = await couple.a.client.rpc('get_draw_chemistry')
    expect(after.error).toBeNull()
    expect(Number(after.data[0].total_points)).toBe(Number(before.data[0].total_points)+20)
    const en = await couple.b.client.rpc('get_current_draw_round_localized',{p_locale:'en'})
    const id = await couple.b.client.rpc('get_current_draw_round_localized',{p_locale:'id'})
    expect(en.error).toBeNull(); expect(id.error).toBeNull()
    expect(en.data[0].secret_word).toBe(english); expect(id.data[0].secret_word).toBe(indonesian)
  })
})
