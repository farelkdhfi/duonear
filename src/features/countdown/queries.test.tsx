import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import * as api from './api'
import * as hooks from './queries'
vi.mock('./api', () => ({
  getCountdowns: vi.fn(),
  getCountdownById: vi.fn(),
  createCountdown: vi.fn(),
  updateCountdown: vi.fn(),
  deleteCountdown: vi.fn(),
  markCountdownCompleted: vi.fn(),
  getActiveCountdownsCount: vi.fn(),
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
describe('countdown query behavior', () => {
  it('useCountdowns loads the expected cache key', async () => {
    vi.mocked(api.getCountdowns).mockResolvedValue([] as Awaited<ReturnType<typeof api.getCountdowns>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCountdowns('r'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getCountdowns).toHaveBeenCalledWith('r')
    expect(client.getQueryData(hooks.countdownKeys.list('r'))).toEqual([])
    unmount()
  })
  it('useCountdown loads the expected cache key', async () => {
    vi.mocked(api.getCountdownById).mockResolvedValue({ id: 'c' } as Awaited<ReturnType<typeof api.getCountdownById>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCountdown('c'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getCountdownById).toHaveBeenCalledWith('c')
    expect(client.getQueryData(hooks.countdownKeys.detail('c'))).toEqual({ id: 'c' })
    unmount()
  })
  it('useActiveCountdownsCount loads the expected cache key', async () => {
    vi.mocked(api.getActiveCountdownsCount).mockResolvedValue(2 as Awaited<ReturnType<typeof api.getActiveCountdownsCount>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useActiveCountdownsCount('r'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getActiveCountdownsCount).toHaveBeenCalledWith('r')
    expect(client.getQueryData([...hooks.countdownKeys.all, 'active-count', 'r'])).toEqual(2)
    unmount()
  })
  it('useCountdowns skips disabled query (1)', () => {
    const { wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCountdowns(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getCountdowns).not.toHaveBeenCalled()
    unmount()
  })
  it('useCountdown skips disabled query (2)', () => {
    const { wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCountdown(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getCountdownById).not.toHaveBeenCalled()
    unmount()
  })
  it('useActiveCountdownsCount skips disabled query (3)', () => {
    const { wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useActiveCountdownsCount(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getActiveCountdownsCount).not.toHaveBeenCalled()
    unmount()
  })
  it('useCreateCountdown invalidates caches on success', async () => {
    vi.mocked(api.createCountdown).mockResolvedValue({ id: 'c', relationship_id: 'r' } as Awaited<ReturnType<typeof api.createCountdown>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useCreateCountdown(), { wrapper })
    await act(async () => { await result.current.mutateAsync({ relationship_id: 'r', title: 'Meet', meetup_date: '2027-01-01' }) })
    expect(api.createCountdown).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.createCountdown).mock.calls[0]?.slice(0, 1)).toEqual([{ relationship_id: 'r', title: 'Meet', meetup_date: '2027-01-01' }])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.list('r') })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: [...hooks.countdownKeys.all, 'active-count', 'r'],
    })
    unmount()
  })
  it('useCreateCountdown does not invalidate on failure', async () => {
    vi.mocked(api.createCountdown).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useCreateCountdown(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ relationship_id: 'r', title: 'Meet', meetup_date: '2027-01-01' })).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('useUpdateCountdown invalidates caches on success', async () => {
    vi.mocked(api.updateCountdown).mockResolvedValue({ id: 'c', relationship_id: 'r' } as Awaited<ReturnType<typeof api.updateCountdown>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useUpdateCountdown(), { wrapper })
    await act(async () => { await result.current.mutateAsync({ id: 'c', title: 'Changed' }) })
    expect(api.updateCountdown).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.updateCountdown).mock.calls[0]?.slice(0, 1)).toEqual([{ id: 'c', title: 'Changed' }])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.list('r') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.detail('c') })
    unmount()
  })
  it('useUpdateCountdown does not invalidate on failure', async () => {
    vi.mocked(api.updateCountdown).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useUpdateCountdown(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ id: 'c', title: 'Changed' })).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('useDeleteCountdown invalidates caches on success', async () => {
    vi.mocked(api.deleteCountdown).mockResolvedValue(undefined as Awaited<ReturnType<typeof api.deleteCountdown>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useDeleteCountdown('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync('c') })
    expect(api.deleteCountdown).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.deleteCountdown).mock.calls[0]?.slice(0, 1)).toEqual(['c'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.list('r') })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: [...hooks.countdownKeys.all, 'active-count', 'r'],
    })
    unmount()
  })
  it('useDeleteCountdown does not invalidate on failure', async () => {
    vi.mocked(api.deleteCountdown).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useDeleteCountdown('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('c')).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('useMarkCountdownCompleted invalidates caches on success', async () => {
    vi.mocked(api.markCountdownCompleted).mockResolvedValue({ id: 'c', relationship_id: 'r' } as Awaited<ReturnType<typeof api.markCountdownCompleted>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useMarkCountdownCompleted(), { wrapper })
    await act(async () => { await result.current.mutateAsync('c') })
    expect(api.markCountdownCompleted).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.markCountdownCompleted).mock.calls[0]?.slice(0, 1)).toEqual(['c'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.list('r') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.countdownKeys.detail('c') })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: [...hooks.countdownKeys.all, 'active-count', 'r'],
    })
    unmount()
  })
  it('useMarkCountdownCompleted does not invalidate on failure', async () => {
    vi.mocked(api.markCountdownCompleted).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useMarkCountdownCompleted(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('c')).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
})
