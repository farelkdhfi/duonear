import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { useQnaRealtime } from './use-qna-realtime'
import { qnaKeys } from './queries'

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

describe('Qna realtime', () => {
  it('skips missing relationship', () => {
    renderHook(() => useQnaRealtime({ relationshipId: undefined }), { wrapper })
    expect(mocks.channel).not.toHaveBeenCalled()
  })
  it('registers a scoped session subscription', () => {
    renderHook(() => useQnaRealtime({ relationshipId: 'r1' }), { wrapper })
    expect(mocks.channel).toHaveBeenCalledWith('qna-sessions-r1')
    expect(channel.on).toHaveBeenCalledWith('postgres_changes', { event: '*', schema: 'public', table: 'qna_sessions', filter: 'relationship_id=eq.r1' }, expect.any(Function))
    expect(channel.subscribe).toHaveBeenCalledTimes(1)
  })
  it('invalidates all three session queries', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    renderHook(() => useQnaRealtime({ relationshipId: 'r1' }), { wrapper })
    emit('qna_sessions', { eventType: 'UPDATE', new: { status: 'pending' } })
    expect(invalidate).toHaveBeenCalledTimes(3)
    for (const key of [qnaKeys.activeSession(), qnaKeys.history(), qnaKeys.sessionsToday()]) expect(invalidate).toHaveBeenCalledWith({ queryKey: key })
  })
  it.each(['pending', 'completed'])('handles completion from %s', status => {
    const onSessionCompleted = vi.fn()
    renderHook(() => useQnaRealtime({ relationshipId: 'r1', onSessionCompleted }), { wrapper })
    emit('qna_sessions', { eventType: 'UPDATE', old: { status }, new: { id: 's1', status: 'completed' } })
    if (status === 'pending') expect(onSessionCompleted).toHaveBeenCalledExactlyOnceWith('s1')
    else expect(onSessionCompleted).not.toHaveBeenCalled()
  })
  it.each(['pending', 'completed'])('handles new %s sessions', status => {
    const onNewSessionStarted = vi.fn()
    renderHook(() => useQnaRealtime({ relationshipId: 'r1', onNewSessionStarted }), { wrapper })
    emit('qna_sessions', { eventType: 'INSERT', new: { status } })
    expect(onNewSessionStarted).toHaveBeenCalledTimes(status === 'pending' ? 1 : 0)
  })
  it('removes the channel on unmount', () => {
    const { unmount } = renderHook(() => useQnaRealtime({ relationshipId: 'r1' }), { wrapper })
    unmount()
    expect(mocks.removeChannel).toHaveBeenCalledExactlyOnceWith(channel)
  })
})
