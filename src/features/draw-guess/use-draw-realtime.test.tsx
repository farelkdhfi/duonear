import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { useDrawRealtime } from './use-draw-realtime'
import { drawKeys } from './queries'

const mocks = vi.hoisted(() => ({ createClient: vi.fn(), channel: vi.fn(), removeChannel: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: mocks.createClient }))
const client = createTestQueryClient()
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
const channel = { on: vi.fn(), subscribe: vi.fn() }
beforeEach(() => {
  vi.resetAllMocks()
  channel.on.mockReturnValue(channel)
  channel.subscribe.mockReturnValue(channel)
  mocks.channel.mockReturnValue(channel)
  mocks.removeChannel.mockResolvedValue('ok')
  mocks.createClient.mockReturnValue({ channel: mocks.channel, removeChannel: mocks.removeChannel })
})
afterEach(() => { cleanup(); client.clear(); vi.restoreAllMocks() })
function emit(table: string, payload: object = {}) {
  const call = channel.on.mock.calls.find(call => call[1].table === table)
  if (!call) throw new Error(`Missing listener: ${table}`)
  act(() => call[2](payload))
}

describe('Draw realtime', () => {
  it('skips missing relationship', () => {
    renderHook(() => useDrawRealtime(undefined), { wrapper })
    expect(mocks.channel).not.toHaveBeenCalled()
  })
  it('registers all four scoped listeners', () => {
    renderHook(() => useDrawRealtime('r1'), { wrapper })
    expect(mocks.channel).toHaveBeenCalledWith('draw-state-r1')
    expect(channel.on).toHaveBeenCalledTimes(4)
    for (const table of ['draw_sessions', 'draw_rounds', 'draw_guesses', 'relationship_chemistry']) {
      expect(channel.on).toHaveBeenCalledWith('postgres_changes', { event: table === 'draw_guesses' ? 'INSERT' : '*', schema: 'public', table, filter: 'relationship_id=eq.r1' }, expect.any(Function))
    }
    expect(channel.subscribe).toHaveBeenCalledTimes(1)
  })
  it.each(['draw_sessions', 'draw_rounds'])('invalidates round on %s changes', table => {
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    renderHook(() => useDrawRealtime('r1'), { wrapper })
    emit(table)
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: drawKeys.round() })
  })
  it('invalidates guesses for the affected round', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    renderHook(() => useDrawRealtime('r1'), { wrapper })
    emit('draw_guesses', { new: { round_id: 'round1' } })
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: drawKeys.guesses('round1') })
  })
  it('invalidates chemistry', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    renderHook(() => useDrawRealtime('r1'), { wrapper })
    emit('relationship_chemistry')
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: drawKeys.chemistry() })
  })
  it('removes the channel on unmount', () => {
    const { unmount } = renderHook(() => useDrawRealtime('r1'), { wrapper })
    unmount()
    expect(mocks.removeChannel).toHaveBeenCalledExactlyOnceWith(channel)
  })
})
