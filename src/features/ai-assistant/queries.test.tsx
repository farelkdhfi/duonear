import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api', () => ({ getOrCreateActiveConversation: vi.fn(), getConversationMessages: vi.fn(), sendMessage: vi.fn(), getMessagesSentToday: vi.fn(), startNewConversation: vi.fn(), deleteConversation: vi.fn(), getMyConversations: vi.fn() }))
import * as api from './api'
import * as hooks from './queries'
import type { AiAssistantConversation, AiAssistantMessage, SendMessageResponse } from './types'
const c: AiAssistantConversation = { id: 'c', user_id: 'u', relationship_id: 'r', title: null, created_at: '2026-01-01', updated_at: '2026-01-01' }
const m: AiAssistantMessage = { id: 'm', conversation_id: 'c', role: 'assistant', content: 'Hi', tools_used: null, created_at: '2026-01-01' }
const response: SendMessageResponse = { message: m, providerUsed: 'groq', toolsUsed: [] }

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { client, wrapper, invalidate: vi.spyOn(client, 'invalidateQueries') }
}
describe('ai-assistant query behavior', () => {
  it('useActiveConversation loads correct cache', async () => {
    vi.mocked(api.getOrCreateActiveConversation).mockResolvedValue(c)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useActiveConversation('r'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getOrCreateActiveConversation).toHaveBeenCalledWith('r')
    expect(client.getQueryData(hooks.aiAssistantKeys.activeConversation('r'))).toEqual(c)
    unmount(); client.clear()
  })
  it('useActiveConversation skips missing id', () => {
    vi.mocked(api.getOrCreateActiveConversation).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useActiveConversation(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getOrCreateActiveConversation).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useConversationMessages loads correct cache', async () => {
    vi.mocked(api.getConversationMessages).mockResolvedValue([m])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useConversationMessages('c'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getConversationMessages).toHaveBeenCalledWith('c')
    expect(client.getQueryData(hooks.aiAssistantKeys.messages('c'))).toEqual([m])
    unmount(); client.clear()
  })
  it('useConversationMessages skips missing id', () => {
    vi.mocked(api.getConversationMessages).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useConversationMessages(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getConversationMessages).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useMessagesSentToday loads correct cache', async () => {
    vi.mocked(api.getMessagesSentToday).mockResolvedValue(2)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMessagesSentToday(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getMessagesSentToday).toHaveBeenCalledWith(expect.objectContaining({ queryKey: hooks.aiAssistantKeys.messagesToday() }))
    expect(client.getQueryData(hooks.aiAssistantKeys.messagesToday())).toEqual(2)
    unmount(); client.clear()
  })
  it('useMyConversations loads correct cache', async () => {
    vi.mocked(api.getMyConversations).mockResolvedValue([c])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMyConversations('r'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getMyConversations).toHaveBeenCalledWith('r')
    expect(client.getQueryData(['ai-assistant', 'conversations', 'r'])).toEqual([c])
    unmount(); client.clear()
  })
  it('useMyConversations skips missing id', () => {
    vi.mocked(api.getMyConversations).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMyConversations(undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle'); expect(api.getMyConversations).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useSendMessage invalidates cache on success', async () => {
    vi.mocked(api.sendMessage).mockResolvedValue(response)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useSendMessage(), { wrapper })
    await act(async () => { await result.current.mutateAsync({ conversationId: 'c', message: 'Hi' }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.aiAssistantKeys.messages('c') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: hooks.aiAssistantKeys.messagesToday() })
    unmount(); client.clear()
  })
  it('useSendMessage does not invalidate on failure', async () => {
    vi.mocked(api.sendMessage).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useSendMessage(), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync({ conversationId: 'c', message: 'Hi' })).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useStartNewConversation invalidates cache on success', async () => {
    vi.mocked(api.startNewConversation).mockResolvedValue(c)

    const { client, wrapper, invalidate } = setup()

    const { result, unmount } = renderHook(
      () => hooks.useStartNewConversation('r'),
      { wrapper },
    )

    await act(async () => {
      await result.current.mutateAsync(undefined)
    })

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: hooks.aiAssistantKeys.activeConversation('r'),
    })

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['ai-assistant', 'conversations', 'r'],
    })

    unmount()
    client.clear()
  })
  it('useStartNewConversation does not invalidate on failure', async () => {
    vi.mocked(api.startNewConversation).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useStartNewConversation('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync(undefined)).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
  it('useDeleteConversation invalidates cache on success', async () => {
    vi.mocked(api.deleteConversation).mockResolvedValue(undefined)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useDeleteConversation('r'), { wrapper })
    await act(async () => { await result.current.mutateAsync('c') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['ai-assistant', 'conversations', 'r'] })
    unmount(); client.clear()
  })
  it('useDeleteConversation does not invalidate on failure', async () => {
    vi.mocked(api.deleteConversation).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useDeleteConversation('r'), { wrapper })
    await act(async () => { await expect(result.current.mutateAsync('c')).rejects.toThrow('failed') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount(); client.clear()
  })
})
