import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api', () => ({ getMoodSummary: vi.fn(), getCompletedMeetups: vi.fn(), getWrappedPreference: vi.fn(), getScreenTimeForWrapped: vi.fn(), upsertWrappedPreference: vi.fn() }))
import * as api from './api'
import * as hooks from './queries'
const pref: Awaited<ReturnType<typeof api.upsertWrappedPreference>> = { id: 'w', relationship_id: 'r', template_id: 'soft', show_mood: true, show_meetup: false, show_goals: true, show_screen_time: true, custom_color_primary: null, custom_color_secondary: null }
const input = { relationshipId: 'r', templateId: 'soft' as const, showMood: true, showMeetup: false, showGoals: true, showScreenTime: true }
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { client, wrapper, invalidate: vi.spyOn(client, 'invalidateQueries') }
}
describe("wrapped query behavior", () => {
  it('useMoodSummary loads scoped cache', async () => {
    vi.mocked(api.getMoodSummary).mockResolvedValue([])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMoodSummary("r", "2026-01-01"), { wrapper })
    try {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(api.getMoodSummary).toHaveBeenCalledWith("r", "2026-01-01")
      expect(client.getQueryData(["wrapped", "mood-summary", "r", "2026-01-01"])).toEqual([])
    } finally { unmount(); client.clear() }
  })
  it('useMoodSummary skips missing relationship', () => {
    vi.mocked(api.getMoodSummary).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useMoodSummary(undefined), { wrapper })
    try { expect(result.current.fetchStatus).toBe('idle'); expect(api.getMoodSummary).not.toHaveBeenCalled() }
    finally { unmount(); client.clear() }
  })
  it('useCompletedMeetups loads scoped cache', async () => {
    vi.mocked(api.getCompletedMeetups).mockResolvedValue([])
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCompletedMeetups("r"), { wrapper })
    try {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(api.getCompletedMeetups).toHaveBeenCalledWith("r")
      expect(client.getQueryData(["wrapped", "completed-meetups", "r"])).toEqual([])
    } finally { unmount(); client.clear() }
  })
  it('useCompletedMeetups skips missing relationship', () => {
    vi.mocked(api.getCompletedMeetups).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useCompletedMeetups(undefined), { wrapper })
    try { expect(result.current.fetchStatus).toBe('idle'); expect(api.getCompletedMeetups).not.toHaveBeenCalled() }
    finally { unmount(); client.clear() }
  })
  it('useWrappedPreference loads scoped cache', async () => {
    vi.mocked(api.getWrappedPreference).mockResolvedValue(pref)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useWrappedPreference("r"), { wrapper })
    try {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(api.getWrappedPreference).toHaveBeenCalledWith("r")
      expect(client.getQueryData(["wrapped", "preference", "r"])).toEqual(pref)
    } finally { unmount(); client.clear() }
  })
  it('useWrappedPreference skips missing relationship', () => {
    vi.mocked(api.getWrappedPreference).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useWrappedPreference(undefined), { wrapper })
    try { expect(result.current.fetchStatus).toBe('idle'); expect(api.getWrappedPreference).not.toHaveBeenCalled() }
    finally { unmount(); client.clear() }
  })
  it('useScreenTimeForWrapped loads scoped cache', async () => {
    vi.mocked(api.getScreenTimeForWrapped).mockResolvedValue(null)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useScreenTimeForWrapped("r"), { wrapper })
    try {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(api.getScreenTimeForWrapped).toHaveBeenCalledWith("r")
      expect(client.getQueryData(["wrapped", "screen-time", "r"])).toEqual(null)
    } finally { unmount(); client.clear() }
  })
  it('useScreenTimeForWrapped skips missing relationship', () => {
    vi.mocked(api.getScreenTimeForWrapped).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useScreenTimeForWrapped(undefined), { wrapper })
    try { expect(result.current.fetchStatus).toBe('idle'); expect(api.getScreenTimeForWrapped).not.toHaveBeenCalled() }
    finally { unmount(); client.clear() }
  })
  it('useUpsertWrappedPreference invalidates after success', async () => {
    vi.mocked(api.upsertWrappedPreference).mockResolvedValue(pref)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpsertWrappedPreference(), { wrapper })
    try {
      await act(async () => { await result.current.mutateAsync(input) })
      expect(api.upsertWrappedPreference).toHaveBeenCalledWith(
        input,
        expect.objectContaining({ client }),
      )
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["wrapped", "preference", "r"] })
    } finally { unmount(); client.clear() }
  })
  it('useUpsertWrappedPreference does not invalidate after failure', async () => {
    vi.mocked(api.upsertWrappedPreference).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpsertWrappedPreference(), { wrapper })
    try {
      await act(async () => { await expect(result.current.mutateAsync(input)).rejects.toThrow('failed') })
      expect(invalidate).not.toHaveBeenCalled()
    } finally { unmount(); client.clear() }
  })
})
