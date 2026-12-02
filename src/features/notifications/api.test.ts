import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from './api'
const db = vi.hoisted(() => ({rpc:vi.fn(),from:vi.fn(),auth:{getUser:vi.fn()}}))
vi.mock('@/lib/supabase/client', () => ({createClient: () => db}))
const denied = {code:'42501',message:'denied'}
beforeEach(() => vi.resetAllMocks())

describe('notifications API', () => {
  it('getMyNotifications calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:[{id:'n'}],error:null})
    expect(await api.getMyNotifications(5)).toEqual([{id:'n'}])
    expect(db.rpc).toHaveBeenCalledWith('get_my_notifications',{p_limit:5})
  })
  it('getMyNotifications propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getMyNotifications(5)).rejects.toEqual(denied)
  })
  it('getUnreadCount calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:2,error:null})
    expect(await api.getUnreadCount()).toEqual(2)
    expect(db.rpc).toHaveBeenCalledWith('get_unread_notification_count')
  })
  it('getUnreadCount propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.getUnreadCount()).rejects.toEqual(denied)
  })
  it('markAsRead calls the expected RPC and returns its result', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.markAsRead('n')).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('mark_notification_read',{p_notification_id:'n'})
  })
  it('markAsRead propagates errors', async () => {
    db.rpc.mockResolvedValue({data:null,error:denied})
    await expect(api.markAsRead('n')).rejects.toEqual(denied)
  })
  it('getMyNotifications handles empty data', async () => {
    db.rpc.mockResolvedValue({data:null,error:null})
    expect(await api.getMyNotifications()).toEqual([])
  })
  it('uses default pagination', async () => {
    db.rpc.mockResolvedValue({data:[],error:null})
    await api.getMyNotifications()
    expect(db.rpc).toHaveBeenCalledWith('get_my_notifications',{p_limit:20})
  })
})
