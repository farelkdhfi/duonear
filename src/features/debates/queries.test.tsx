import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api', () => ({ createDebate: vi.fn(), deleteDebate: vi.fn(), getDebate: vi.fn(), getDebateMessages: vi.fn(), getDebates: vi.fn(), requestAiAnalysis: vi.fn(), resolveDebate: vi.fn(), sendDebateMessage: vi.fn(), updateDebatePersona: vi.fn() }))
const realtime = vi.hoisted(() => ({ channel: vi.fn(), on: vi.fn(), subscribe: vi.fn(), removeChannel: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ channel: realtime.channel, removeChannel: realtime.removeChannel }) }))
import * as api from './api'
import * as hooks from './queries'
import type { Debate, DebateMessage } from './types'
const d: Debate = { id: 'd', relationship_id: 'r', created_by: 'u', title: 'Topic', status: 'active', max_messages: 3, resolved_at: null, ai_processing_requested_by: null, ai_processing_started_at: null, ai_persona: 'formal', created_at: '2026-01-01', updated_at: '2026-01-01' }
const m: DebateMessage = { id: 'm', debate_id: 'd', sender_id: 'u', role: 'user', content: 'Hi', ai_analysis: null, is_final_verdict: false, ai_provider: null, created_at: '2026-01-01' }

function setup() {
  const channel = { on: realtime.on, subscribe: realtime.subscribe }
  realtime.channel.mockReturnValue(channel); realtime.on.mockReturnValue(channel); realtime.subscribe.mockReturnValue(channel)

  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { client, wrapper, invalidate: vi.spyOn(client, 'invalidateQueries') }
}
describe('debates query behavior', () => {
  it('useDebates loads correct cache', async () => {
    vi.mocked(api.getDebates).mockResolvedValue([d])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebates('r'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getDebates).toHaveBeenCalledWith('r')
    expect(client.getQueryData(hooks.debatesKeys.list('r'))).toEqual([d])
    unmount(); client.clear()
  })
  it('useDebates skips missing id', () => {
    vi.mocked(api.getDebates).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebates(''), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getDebates).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useDebate loads correct cache', async () => {
    vi.mocked(api.getDebate).mockResolvedValue(d)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebate('d'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getDebate).toHaveBeenCalledWith('d')
    expect(client.getQueryData(hooks.debatesKeys.detail('d'))).toEqual(d)
    unmount(); client.clear()
  })
  it('useDebate skips missing id', () => {
    vi.mocked(api.getDebate).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebate(''), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getDebate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useDebateMessages loads correct cache', async () => {
    vi.mocked(api.getDebateMessages).mockResolvedValue([m])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebateMessages('d'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getDebateMessages).toHaveBeenCalledWith('d')
    expect(client.getQueryData(hooks.debatesKeys.messages('d'))).toEqual([m])
    unmount(); client.clear()
  })
  it('useDebateMessages skips missing id', () => {
    vi.mocked(api.getDebateMessages).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useDebateMessages(''), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getDebateMessages).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useCreateDebate invalidates cache on success', async () => {
    vi.mocked(api.createDebate).mockResolvedValue(d)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useCreateDebate('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync({ relationshipId: 'r', title: 'Topic' }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.list('r') })
    unmount(); client.clear()
  })
  it('useCreateDebate does not invalidate on failure', async () => {
    vi.mocked(api.createDebate).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useCreateDebate('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ relationshipId: 'r', title: 'Topic' })).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useUpdateDebatePersona invalidates cache on success', async () => {
    vi.mocked(api.updateDebatePersona).mockResolvedValue('d')
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpdateDebatePersona('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync({ debateId: 'd', aiPersona: 'lembut' }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.detail('d') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.list('r') })
    unmount(); client.clear()
  })
  it('useUpdateDebatePersona does not invalidate on failure', async () => {
    vi.mocked(api.updateDebatePersona).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpdateDebatePersona('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ debateId: 'd', aiPersona: 'lembut' })).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useDeleteDebate invalidates cache on success', async () => {
    vi.mocked(api.deleteDebate).mockResolvedValue('d')
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useDeleteDebate('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync('d') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.list('r') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.all })
    unmount(); client.clear()
  })
  it('useDeleteDebate does not invalidate on failure', async () => {
    vi.mocked(api.deleteDebate).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useDeleteDebate('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('d')).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useSendDebateMessage invalidates cache on success', async () => {
    vi.mocked(api.sendDebateMessage).mockResolvedValue(m)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useSendDebateMessage('d'), { wrapper })
    await act(async () => { await result.current.mutateAsync({ debateId: 'd', content: 'Hi' }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.messages('d') })
    unmount(); client.clear()
  })
  it('useSendDebateMessage does not invalidate on failure', async () => {
    vi.mocked(api.sendDebateMessage).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useSendDebateMessage('d'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ debateId: 'd', content: 'Hi' })).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useRequestAiAnalysis invalidates cache on success', async () => {
    vi.mocked(api.requestAiAnalysis).mockResolvedValue({})
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useRequestAiAnalysis('d'), { wrapper })
    await act(async () => { await result.current.mutateAsync({ debateId: 'd' }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.messages('d') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.detail('d') })
    unmount(); client.clear()
  })
  it('passes the selected locale to the AI mutation', async () => {
    vi.mocked(api.requestAiAnalysis).mockResolvedValue({})
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useRequestAiAnalysis('d', 'en'), { wrapper })
    await act(async () => { await result.current.mutateAsync({ debateId: 'd' }) })
    expect(api.requestAiAnalysis).toHaveBeenLastCalledWith({ debateId: 'd', locale: 'en' })
    unmount(); client.clear()
  })
  it('useRequestAiAnalysis does not invalidate on failure', async () => {
    vi.mocked(api.requestAiAnalysis).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useRequestAiAnalysis('d'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ debateId: 'd' })).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useResolveDebate invalidates cache on success', async () => {
    vi.mocked(api.resolveDebate).mockResolvedValue('d')
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useResolveDebate('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync('d') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.detail('d') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.debatesKeys.list('r') })
    unmount(); client.clear()
  })
  it('useResolveDebate does not invalidate on failure', async () => {
    vi.mocked(api.resolveDebate).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useResolveDebate('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('d')).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('removes realtime subscription on unmount', () => {
    vi.mocked(api.getDebates).mockResolvedValue([])
    const { client, wrapper } = setup()
    const { unmount } = renderHook(() => hooks.useDebates('r'), { wrapper })
    expect(realtime.channel).toHaveBeenCalledWith('debates-list-r')
    unmount(); expect(realtime.removeChannel).toHaveBeenCalled(); client.clear()
  })

  it('useAutoFinalVerdict invalidates the correct relationship cache', () => {
    const { client, wrapper, invalidate } = setup()

    const { unmount } = renderHook(
      () => hooks.useAutoFinalVerdict('d'),
      { wrapper },
    )

    try {
      expect(realtime.channel).toHaveBeenCalledWith(
        'debate-status-d',
      )

      const callback = realtime.on.mock.calls[0]?.[2]

      expect(callback).toBeTypeOf('function')

      act(() => {
        callback({
          new: {
            ...d,
            status: 'resolved',
          },
        })
      })

      expect(invalidate).toHaveBeenCalledWith({
        queryKey: hooks.debatesKeys.detail('d'),
      })

      expect(invalidate).toHaveBeenCalledWith({
        queryKey: hooks.debatesKeys.list('r'),
      })

      expect(invalidate).not.toHaveBeenCalledWith({
        queryKey: hooks.debatesKeys.list('d'),
      })
    } finally {
      unmount()
      client.clear()
    }
  })
})
