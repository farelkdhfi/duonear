import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from './api'
const db = vi.hoisted(() => ({rpc:vi.fn(),from:vi.fn(),auth:{getUser:vi.fn()}}))
vi.mock('@/lib/supabase/client', () => ({createClient: () => db}))
const denied = {code:'42501',message:'denied'}
beforeEach(() => vi.resetAllMocks())

describe('draw-guess API', () => {
  it('startDrawSession calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{session_id:'s'}],error:null})
    expect(await api.startDrawSession()).toEqual('s')
    expect(db.rpc).toHaveBeenCalledWith('start_draw_session')
  })
  it('startDrawSession propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.startDrawSession()).rejects.toThrow('denied')
  })
  it('getCurrentRound calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{round_id:'r'}],error:null})
    expect(await api.getCurrentRound()).toEqual({round_id:'r'})
    expect(db.rpc).toHaveBeenCalledWith('get_current_draw_round_localized',{p_locale:'id'})
  })
  it('getCurrentRound propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getCurrentRound()).rejects.toThrow('denied')
  })
  it('getDrawChoices calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{word_id:'w'}],error:null})
    expect(await api.getDrawChoices('r')).toEqual([{word_id:'w'}])
    expect(db.rpc).toHaveBeenCalledWith('get_draw_choices_localized',{p_round_id:'r',p_locale:'id'})
  })
  it('getDrawChoices propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getDrawChoices('r')).rejects.toThrow('denied')
  })
  it('chooseDrawWord calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.chooseDrawWord('r','w')).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('choose_draw_word',{p_round_id:'r',p_word_id:'w'})
  })
  it('chooseDrawWord propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.chooseDrawWord('r','w')).rejects.toThrow('denied')
  })
  it('submitDrawGuess calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:{is_correct:true},error:null})
    expect(await api.submitDrawGuess('r','apple')).toEqual({is_correct:true})
    expect(db.rpc).toHaveBeenCalledWith('submit_draw_guess',{p_round_id:'r',p_guess:'apple'})
  })
  it('submitDrawGuess propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.submitDrawGuess('r','apple')).rejects.toThrow('denied')
  })
  it('expireDrawRound calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.expireDrawRound('r')).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('expire_draw_round',{p_round_id:'r'})
  })
  it('expireDrawRound propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.expireDrawRound('r')).rejects.toThrow('denied')
  })
  it('nextDrawRound calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{round_id:'r2'}],error:null})
    expect(await api.nextDrawRound('s')).toEqual('r2')
    expect(db.rpc).toHaveBeenCalledWith('next_draw_round',{p_session_id:'s'})
  })
  it('nextDrawRound propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.nextDrawRound('s')).rejects.toThrow('denied')
  })
  it('endDrawSession calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.endDrawSession()).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('end_draw_session')
  })
  it('endDrawSession propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.endDrawSession()).rejects.toThrow('denied')
  })
  it('getDrawChemistry calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{score:4}],error:null})
    expect(await api.getDrawChemistry()).toEqual({score:4})
    expect(db.rpc).toHaveBeenCalledWith('get_draw_chemistry')
  })
  it('getDrawChemistry propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getDrawChemistry()).rejects.toThrow('denied')
  })
  it('getDrawClue calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{pattern:'a____'}],error:null})
    expect(await api.getDrawClue('r')).toEqual({pattern:'a____'})
    expect(db.rpc).toHaveBeenCalledWith('get_draw_clue_localized',{p_round_id:'r',p_locale:'id'})
  })
  it('getDrawClue propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getDrawClue('r')).rejects.toThrow('denied')
  })
  it('getCurrentRound handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getCurrentRound()).toEqual(null)
  })
  it('getDrawChoices handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getDrawChoices('r')).toEqual([])
  })
  it('getDrawChemistry handles empty data', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    expect(await api.getDrawChemistry()).toEqual(null)
  })
  it('getDrawClue handles empty data', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    expect(await api.getDrawClue('r')).toEqual(null)
  })
  it('scopes guesses to the round and orders chronologically', async () => {
    const order = vi.fn().mockResolvedValue({data:[{id:'g'}],error:null})
    const eq = vi.fn(() => ({order}))
    const select = vi.fn(() => ({eq}))
    db.from.mockReturnValue({select})
    expect(await api.getRoundGuesses('r')).toEqual([{id:'g'}])
    expect(db.from).toHaveBeenCalledWith('draw_guesses')
    expect(eq).toHaveBeenCalledWith('round_id','r')
    expect(order).toHaveBeenCalledWith('created_at',{ascending:true})
  })
  it.each([null,[]])('handles empty guesses %j', async data => {
    db.from.mockReturnValue({select:()=>({eq:()=>({order:async()=>({data,error:null})})})})
    expect(await api.getRoundGuesses('r')).toEqual([])
  })
  it('propagates guesses query error', async () => {
    db.from.mockReturnValue({select:()=>({eq:()=>({order:async()=>({data:null,error:denied})})})})
    await expect(api.getRoundGuesses('r')).rejects.toThrow('denied')
  })
})

 describe('localized game reads', () => {
  it('passes English to the round RPC', async () => {
    db.rpc.mockResolvedValue({data:[{secret_word:'Cat'}],error:null})
    expect(await api.getCurrentRound('en')).toEqual({secret_word:'Cat'})
    expect(db.rpc).toHaveBeenCalledWith('get_current_draw_round_localized',{p_locale:'en'})
  })
  it('passes English to the choices RPC without changing IDs', async () => {
    db.rpc.mockResolvedValue({data:[{word_id:'w',word:'Cat'}],error:null})
    expect(await api.getDrawChoices('r','en')).toEqual([{word_id:'w',word:'Cat'}])
    expect(db.rpc).toHaveBeenCalledWith('get_draw_choices_localized',{p_round_id:'r',p_locale:'en'})
  })
  it('passes English to the clue RPC', async () => {
    db.rpc.mockResolvedValue({data:[{pattern:'c__'}],error:null})
    expect(await api.getDrawClue('r','en')).toEqual({pattern:'c__'})
    expect(db.rpc).toHaveBeenCalledWith('get_draw_clue_localized',{p_round_id:'r',p_locale:'en'})
  })
})
