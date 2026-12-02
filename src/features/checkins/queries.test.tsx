import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { checkinKeys, useTodayCheckin, useUpsertCheckin } from './queries'
import * as api from './api'

vi.mock('./api')
function setup() {
  const client = createTestQueryClient()
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
describe('checkins query behavior', () => {
  beforeEach(() => vi.resetAllMocks())
  it('loads data under the scoped cache key', async () => {
    vi.mocked(api.getTodayCheckin).mockResolvedValue([])
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useTodayCheckin('r','2027-01-01'), {wrapper})
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getTodayCheckin).toHaveBeenCalledWith('r','2027-01-01')
    expect(client.getQueryData(checkinKeys.today('r','2027-01-01'))).toEqual([])
    unmount()
    client.clear()
  })
  it('does not fetch with missing identifier', () => {
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useTodayCheckin('', '2027-01-01'), {wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getTodayCheckin).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
  it('invalidates affected caches on success', async () => {
    vi.mocked(api.upsertCheckin).mockResolvedValue({id:'created'} as Awaited<ReturnType<typeof api.upsertCheckin>>)
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useUpsertCheckin(), {wrapper})
    await act(async () => { await result.current.mutateAsync({relationshipId:'r',date:'2027-01-01',values:{mood:'happy',energy:5,stress:2}}) })
    expect(invalidate).toHaveBeenCalledWith({queryKey:checkinKeys.today('r','2027-01-01')})
    expect(invalidate).toHaveBeenCalledWith({queryKey:checkinKeys.history('r')})
    expect(invalidate).toHaveBeenCalledWith({queryKey:[...checkinKeys.all,'edit-count','r','2027-01-01']})
    unmount()
    client.clear()
  })
  it('does not invalidate caches on failure', async () => {
    vi.mocked(api.upsertCheckin).mockRejectedValue(new Error('denied'))
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useUpsertCheckin(), {wrapper})
    await act(async () => { await expect(result.current.mutateAsync({relationshipId:'r',date:'2027-01-01',values:{mood:'happy',energy:5,stress:2}})).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
})
