import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from './api'
const db = vi.hoisted(() => ({rpc:vi.fn(),from:vi.fn(),auth:{getUser:vi.fn()}}))
vi.mock('@/lib/supabase/client', () => ({createClient: () => db}))
const denied = {code:'42501',message:'denied'}
beforeEach(() => vi.resetAllMocks())

describe('qna API', () => {
  it('getRandomQuestion calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:{id:'q'},error:null})
    expect(await api.getRandomQuestion('deep_talk')).toEqual({id:'q'})
    expect(db.rpc).toHaveBeenCalledWith('get_random_qna_question',{p_category:'deep_talk'})
  })
  it('getRandomQuestion propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getRandomQuestion('deep_talk')).rejects.toMatchObject({key:'forbidden'})
  })
  it('startSession calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:{id:'s'},error:null})
    expect(await api.startSession('q')).toEqual({id:'s'})
    expect(db.rpc).toHaveBeenCalledWith('start_qna_session',{p_question_id:'q'})
  })
  it('startSession propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.startSession('q')).rejects.toMatchObject({key:'forbidden'})
  })
  it('submitAnswer calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:{ok:true},error:null})
    expect(await api.submitAnswer('s','answer')).toEqual({ok:true})
    expect(db.rpc).toHaveBeenCalledWith('submit_qna_answer',{p_session_id:'s',p_answer_text:'answer'})
  })
  it('submitAnswer propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.submitAnswer('s','answer')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getActiveSession calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{session_id:'s'}],error:null})
    expect(await api.getActiveSession()).toEqual({session_id:'s'})
    expect(db.rpc).toHaveBeenCalledWith('get_active_qna_session_bilingual')
  })
  it('getActiveSession propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getActiveSession()).rejects.toMatchObject({key:'forbidden'})
  })
  it('getSessionDetail calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{session_id:'s'}],error:null})
    expect(await api.getSessionDetail('s')).toEqual({session_id:'s'})
    expect(db.rpc).toHaveBeenCalledWith('get_qna_session_detail_bilingual',{p_session_id:'s'})
  })
  it('getSessionDetail propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getSessionDetail('s')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getHistory calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{session_id:'s'}],error:null})
    expect(await api.getHistory(2, 4)).toEqual([{session_id:'s'}])
    expect(db.rpc).toHaveBeenCalledWith('get_qna_history_bilingual',{p_limit:2,p_offset:4})
  })
  it('getHistory propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getHistory(2, 4)).rejects.toMatchObject({key:'forbidden'})
  })
  it('deleteSession calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.deleteSession('s')).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('delete_qna_session',{p_session_id:'s'})
  })
  it('deleteSession propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.deleteSession('s')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getSessionsCreatedToday calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:3,error:null})
    expect(await api.getSessionsCreatedToday()).toEqual(3)
    expect(db.rpc).toHaveBeenCalledWith('get_qna_sessions_created_today')
  })
  it('getSessionsCreatedToday propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getSessionsCreatedToday()).rejects.toMatchObject({key:'forbidden'})
  })
  it('rerollQuestion calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:{question_id:'q2'},error:null})
    expect(await api.rerollQuestion('s')).toEqual({question_id:'q2'})
    expect(db.rpc).toHaveBeenCalledWith('reroll_qna_question',{p_session_id:'s'})
  })
  it('rerollQuestion propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.rerollQuestion('s')).rejects.toMatchObject({key:'forbidden'})
  })
  it('getActiveSession handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getActiveSession()).toEqual(null)
  })
  it('getHistory handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getHistory()).toEqual([])
  })
  it('getSessionDetail handles empty data', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    expect(await api.getSessionDetail('s')).toEqual(undefined)
  })
  it('uses default pagination', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    await api.getHistory()
    expect(db.rpc).toHaveBeenCalledWith('get_qna_history_bilingual',{p_limit:20,p_offset:0})
  })
})
