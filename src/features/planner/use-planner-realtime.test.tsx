import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { usePlannerRealtime } from './use-planner-realtime'
import { plannerKeys } from './queries'
const mocks = vi.hoisted(() => ({ createClient: vi.fn(), channel: vi.fn(), removeChannel: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: mocks.createClient }))
const client = createTestQueryClient()
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
function makeChannel() {
  const channel = { on: vi.fn(), subscribe: vi.fn() }
  channel.on.mockReturnValue(channel)
  channel.subscribe.mockReturnValue(channel)
  return channel
}
let first: ReturnType<typeof makeChannel>
beforeEach(() => {
  vi.resetAllMocks()
  first = makeChannel()
  mocks.channel.mockReturnValue(first)
  mocks.removeChannel.mockResolvedValue('ok')
  mocks.createClient.mockReturnValue({ channel: mocks.channel, removeChannel: mocks.removeChannel })
})
afterEach(() => { cleanup(); client.clear(); vi.restoreAllMocks() })
describe('Planner realtime', () => {
  it('skips an empty identifier', () => {
    renderHook(() => usePlannerRealtime({ relationshipId: '' }), { wrapper })
    expect(mocks.channel).not.toHaveBeenCalled()
  })
  it('registers the scoped subscription', () => {
    renderHook(() => usePlannerRealtime({ relationshipId: 'r1' }), { wrapper })
    expect(mocks.channel).toHaveBeenCalledWith('planner:r1')
    expect(first.on).toHaveBeenCalledWith('postgres_changes', { event: '*', schema: 'public', table: 'planner_events', filter: 'relationship_id=eq.r1' }, expect.any(Function))
    expect(first.subscribe).toHaveBeenCalledTimes(1)
  })
  it('invalidates the expected query on a change', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    renderHook(() => usePlannerRealtime({ relationshipId: 'r1' }), { wrapper })
    expect(invalidate).not.toHaveBeenCalled()
    act(() => first.on.mock.calls[0][2]({}))
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: plannerKeys.relationship('r1') })
  })
  it('removes the channel on unmount', () => {
    const { unmount } = renderHook(() => usePlannerRealtime({ relationshipId: 'r1' }), { wrapper })
    unmount()
    expect(mocks.removeChannel).toHaveBeenCalledExactlyOnceWith(first)
  })
  it('replaces the old channel when the identifier changes', () => {
    const { rerender, unmount } = renderHook(({ id }) => usePlannerRealtime({ relationshipId: id }), { wrapper, initialProps: { id: 'r1' } })
    const second = makeChannel()
    mocks.channel.mockReturnValue(second)
    rerender({ id: 'r2' })
    expect(mocks.removeChannel).toHaveBeenCalledExactlyOnceWith(first)
    expect(mocks.channel).toHaveBeenLastCalledWith('planner:r2')
    expect(second.on).toHaveBeenCalledWith('postgres_changes', expect.objectContaining({ filter: 'relationship_id=eq.r2' }), expect.any(Function))
    expect(second.subscribe).toHaveBeenCalledTimes(1)
    unmount()
    expect(mocks.removeChannel).toHaveBeenLastCalledWith(second)
  })
})
