import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import * as api from './api'
import * as hooks from './queries'
vi.mock('./api', () => ({
  getRandomQuestion: vi.fn(),
  startSession: vi.fn(),
  submitAnswer: vi.fn(),
  getActiveSession: vi.fn(),
  getSessionDetail: vi.fn(),
  getHistory: vi.fn(),
  deleteSession: vi.fn(),
  getSessionsCreatedToday: vi.fn(),
  rerollQuestion: vi.fn(),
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
const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
describe('qna query behavior', () => {
  it('useActiveSession loads the expected cache key', async () => {
    vi.mocked(api.getActiveSession).mockResolvedValue(null as Awaited<ReturnType<typeof api.getActiveSession>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useActiveSession(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getActiveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: hooks.qnaKeys.activeSession(),
      }),
    )
    expect(client.getQueryData(hooks.qnaKeys.activeSession())).toEqual(null)
    unmount()
  })
  it('useSessionDetail loads the expected cache key', async () => {
    vi.mocked(api.getSessionDetail).mockResolvedValue({ session_id: 's' } as Awaited<ReturnType<typeof api.getSessionDetail>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useSessionDetail('s'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getSessionDetail).toHaveBeenCalledWith('s')
    expect(client.getQueryData(hooks.qnaKeys.sessionDetail('s'))).toEqual({ session_id: 's' })
    unmount()
  })
  it('useQnaHistory loads the expected cache key', async () => {
    vi.mocked(api.getHistory).mockResolvedValue([] as Awaited<ReturnType<typeof api.getHistory>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useQnaHistory(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getHistory).toHaveBeenCalledWith()
    expect(client.getQueryData(hooks.qnaKeys.history())).toEqual([])
    unmount()
  })
  it('useSessionsCreatedToday loads the expected cache key', async () => {
    vi.mocked(api.getSessionsCreatedToday).mockResolvedValue(2 as Awaited<ReturnType<typeof api.getSessionsCreatedToday>>)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useSessionsCreatedToday(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getSessionsCreatedToday).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: hooks.qnaKeys.sessionsToday(),
      }),
    )
    expect(client.getQueryData(hooks.qnaKeys.sessionsToday())).toEqual(2)
    unmount()
  })
  it('useSessionDetail skips disabled query (1)', () => {
    const { wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useSessionDetail(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getSessionDetail).not.toHaveBeenCalled()
    unmount()
  })
  it('useSubmitAnswer invalidates caches on success', async () => {
    vi.mocked(api.submitAnswer).mockResolvedValue(undefined as Awaited<ReturnType<typeof api.submitAnswer>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useSubmitAnswer(), { wrapper })
    await act(async () => { await result.current.mutateAsync({ sessionId: 's', answerText: 'answer' }) })
    expect(api.submitAnswer).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.submitAnswer).mock.calls[0]?.slice(0, 2)).toEqual(['s', 'answer'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.activeSession() })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.history() })
    unmount()
  })
  it('useSubmitAnswer does not invalidate on failure', async () => {
    vi.mocked(api.submitAnswer).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useSubmitAnswer(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ sessionId: 's', answerText: 'answer' })).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('useDeleteSession invalidates caches on success', async () => {
    vi.mocked(api.deleteSession).mockResolvedValue(undefined as Awaited<ReturnType<typeof api.deleteSession>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useDeleteSession(), { wrapper })
    await act(async () => { await result.current.mutateAsync('s') })
    expect(api.deleteSession).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.deleteSession).mock.calls[0]?.slice(0, 1)).toEqual(['s'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.history() })
    unmount()
  })
  it('useDeleteSession does not invalidate on failure', async () => {
    vi.mocked(api.deleteSession).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useDeleteSession(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('s')).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('useRerollQuestion invalidates caches on success', async () => {
    vi.mocked(api.rerollQuestion).mockResolvedValue(undefined as Awaited<ReturnType<typeof api.rerollQuestion>>)
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useRerollQuestion(), { wrapper })
    await act(async () => { await result.current.mutateAsync('s') })
    expect(api.rerollQuestion).toHaveBeenCalledTimes(1)
    expect(vi.mocked(api.rerollQuestion).mock.calls[0]?.slice(0, 1)).toEqual(['s'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.activeSession() })
    unmount()
  })
  it('useRerollQuestion does not invalidate on failure', async () => {
    vi.mocked(api.rerollQuestion).mockRejectedValue(new Error('denied'))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useRerollQuestion(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('s')).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
  })
  it('starts a session with selected question and navigates', async () => {
    vi.mocked(api.getRandomQuestion).mockResolvedValue({ id: 'q' } as Awaited<ReturnType<typeof api.getRandomQuestion>>)
    vi.mocked(api.startSession).mockResolvedValue({ id: 's' })
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result, unmount } = renderHook(() => hooks.useStartNewQna(), { wrapper })
    await act(async () => { await result.current.mutateAsync('deep_talk') })
    expect(api.getRandomQuestion).toHaveBeenCalledWith('deep_talk')
    expect(api.startSession).toHaveBeenCalledWith('q')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.sessionsToday() })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.qnaKeys.activeSession() })
    expect(push).toHaveBeenCalledWith('/qna/session')
    unmount()
  })
  it('does not start or navigate when question selection fails', async () => {
    vi.mocked(api.getRandomQuestion).mockRejectedValue(new Error('exhausted'))
    const { wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useStartNewQna(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('future')).rejects.toThrow('exhausted') })
    expect(api.startSession).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
    unmount()
  })
})
