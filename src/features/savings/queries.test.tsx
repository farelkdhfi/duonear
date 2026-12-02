import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { savingsKeys, useGoalSavings, useCreateSaving } from './queries'
import * as api from './api'

vi.mock('./api')
function setup() {
  const client = createTestQueryClient()
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
describe('savings query behavior', () => {
  beforeEach(() => vi.resetAllMocks())
  it('loads data under the scoped cache key', async () => {
    vi.mocked(api.getGoalSavings).mockResolvedValue([])
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useGoalSavings('g'), {wrapper})
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getGoalSavings).toHaveBeenCalledWith('g')
    expect(client.getQueryData(savingsKeys.goal('g'))).toEqual([])
    unmount()
    client.clear()
  })
  it('does not fetch with missing identifier', () => {
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useGoalSavings(''), {wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getGoalSavings).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
  it('invalidates affected caches on success', async () => {
    vi.mocked(api.createSaving).mockResolvedValue({id:'created'} as Awaited<ReturnType<typeof api.createSaving>>)
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateSaving(), {wrapper})
    await act(async () => { await result.current.mutateAsync({relationshipId:'r',goalId:'g',amount:100}) })
    expect(invalidate).toHaveBeenCalledWith({queryKey:savingsKeys.goal('g')})
    unmount()
    client.clear()
  })
  it('does not invalidate caches on failure', async () => {
    vi.mocked(api.createSaving).mockRejectedValue(new Error('denied'))
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateSaving(), {wrapper})
    await act(async () => { await expect(result.current.mutateAsync({relationshipId:'r',goalId:'g',amount:100})).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
})
