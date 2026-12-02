import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api', () => ({ getTemplatePreference: vi.fn(), upsertTemplatePreference: vi.fn() }))
import * as api from './api'
import * as hooks from './queries'
const pref: Awaited<ReturnType<typeof api.upsertTemplatePreference>> = { id: 's', relationship_id: 'r', template_mode: 'preset', preset_id: 'sunset', custom_color_from: null, custom_color_via: null, custom_color_to: null }
const input = { relationshipId: 'r', templateMode: 'preset' as const, presetId: 'sunset' }
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { client, wrapper, invalidate: vi.spyOn(client, 'invalidateQueries') }
}
describe("share-template query behavior", () => {
  it('useTemplatePreference loads scoped cache', async () => {
    vi.mocked(api.getTemplatePreference).mockResolvedValue(pref)
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useTemplatePreference("r"), { wrapper })
    try {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(api.getTemplatePreference).toHaveBeenCalledWith("r")
      expect(client.getQueryData(["share-template", "preference", "r"])).toEqual(pref)
    } finally { unmount(); client.clear() }
  })
  it('useTemplatePreference skips missing relationship', () => {
    vi.mocked(api.getTemplatePreference).mockClear()
    const { client, wrapper } = setup()
    const { result, unmount } = renderHook(() => hooks.useTemplatePreference(undefined), { wrapper })
    try { expect(result.current.fetchStatus).toBe('idle'); expect(api.getTemplatePreference).not.toHaveBeenCalled() }
    finally { unmount(); client.clear() }
  })
  it('useUpsertTemplatePreference invalidates after success', async () => {
    vi.mocked(api.upsertTemplatePreference).mockResolvedValue(pref)
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpsertTemplatePreference(), { wrapper })
    try {
      await act(async () => { await result.current.mutateAsync(input) })
      expect(api.upsertTemplatePreference).toHaveBeenCalledWith(
        input,
        expect.objectContaining({ client }),
      )
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["share-template", "preference", "r"] })
    } finally { unmount(); client.clear() }
  })
  it('useUpsertTemplatePreference does not invalidate after failure', async () => {
    vi.mocked(api.upsertTemplatePreference).mockRejectedValue(new Error('failed'))
    const { client, wrapper, invalidate } = setup()
    const { result, unmount } = renderHook(() => hooks.useUpsertTemplatePreference(), { wrapper })
    try {
      await act(async () => { await expect(result.current.mutateAsync(input)).rejects.toThrow('failed') })
      expect(invalidate).not.toHaveBeenCalled()
    } finally { unmount(); client.clear() }
  })
})
