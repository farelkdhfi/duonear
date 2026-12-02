import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import * as api from './api'
import * as hooks from './queries'
vi.mock('./api', () => ({
  getMyNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markAsRead: vi.fn(),
}))
const clients: ReturnType<typeof createTestQueryClient>[] = []
function setup() {
  const client = createTestQueryClient()
  clients.push(client)
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { client, wrapper }
}
beforeEach(() => vi.resetAllMocks())
afterEach(() => { clients.splice(0).forEach(c => c.clear()) })
describe('notifications query behavior', () => {
  it('useMyNotifications loads the expected cache key', async () => {
    vi.mocked(api.getMyNotifications).mockResolvedValue([] as Awaited<ReturnType<typeof api.getMyNotifications>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMyNotifications(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getMyNotifications).toHaveBeenCalledWith()
    expect(client.getQueryData(hooks.notificationKeys.list())).toEqual([])
    unmount()
  })
  it('useUnreadNotificationCount loads the expected cache key', async () => {
    vi.mocked(api.getUnreadCount).mockResolvedValue(2 as Awaited<ReturnType<typeof api.getUnreadCount>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useUnreadNotificationCount(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getUnreadCount).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: hooks.notificationKeys.unreadCount(),
      }),
    )
    expect(client.getQueryData(hooks.notificationKeys.unreadCount())).toEqual(2)
    unmount()
  })
  it('useMarkNotificationRead invalidates caches on success', async () => {
    vi.mocked(api.markAsRead).mockResolvedValue(undefined as Awaited<ReturnType<typeof api.markAsRead>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useMarkNotificationRead(), { wrapper })
    await act(async () => { await result.current.mutateAsync('n') })
    expect(api.markAsRead).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.markAsRead).mock.calls[0]?.slice(0, 1)).toEqual(['n'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.notificationKeys.list() })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.notificationKeys.unreadCount() })
    unmount()
  })
  it('useMarkNotificationRead does not invalidate on failure', async () => {
    vi.mocked(api.markAsRead).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useMarkNotificationRead(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('n')).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
})
