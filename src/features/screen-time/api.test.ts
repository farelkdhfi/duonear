import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
const mock = vi.hoisted(() => ({ db: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  rpc: (...args: unknown[]) => mock.db().rpc(...args),
  from: (...args: unknown[]) => mock.db().from(...args),
}) }))
import * as api from './api'
const failure = { message: 'database failure' }
function setup(config: FakeSupabaseConfig = {}) {
  const db = createFakeSupabase(config)
  mock.db.mockReturnValue(db)
  return db
}
beforeEach(() => mock.db.mockReset())
describe("screen-time API", () => {
  it('calls get_my_screen_time (getMyScreenTime) with correct arguments', async () => {
    const db = setup({'rpc.get_my_screen_time': {data:{total_seconds:20}}})
    expect(await api.getMyScreenTime()).toEqual({total_seconds:20})
    expect(db.rpc).toHaveBeenCalledWith('get_my_screen_time')
  })
  it('propagates get_my_screen_time failure', async () => {
    setup({'rpc.get_my_screen_time': {error:failure}})
    await expect(api.getMyScreenTime()).rejects.toEqual(failure)
  })
  it('calls add_screen_time (addScreenTime) with correct arguments', async () => {
    const db = setup({'rpc.add_screen_time': {data:{total_seconds:30}}})
    expect(await api.addScreenTime(30)).toEqual({total_seconds:30})
    expect(db.rpc).toHaveBeenCalledWith('add_screen_time',{p_seconds:30})
  })
  it('propagates add_screen_time failure', async () => {
    setup({'rpc.add_screen_time': {error:failure}})
    await expect(api.addScreenTime(30)).rejects.toEqual(failure)
  })
  it('calls set_screen_time_icon_theme (setScreenTimeIconTheme) with correct arguments', async () => {
    const db = setup({'rpc.set_screen_time_icon_theme': {data:{icon_theme:"moon"}}})
    expect(await api.setScreenTimeIconTheme("moon")).toEqual({icon_theme:"moon"})
    expect(db.rpc).toHaveBeenCalledWith('set_screen_time_icon_theme',{p_theme:"moon"})
  })
  it('propagates set_screen_time_icon_theme failure', async () => {
    setup({'rpc.set_screen_time_icon_theme': {error:failure}})
    await expect(api.setScreenTimeIconTheme("moon")).rejects.toEqual(failure)
  })
  it('returns null without tracking', async () => {
    setup(); expect(await api.getMyScreenTime()).toBeNull()
  })
})
