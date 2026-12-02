import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { goalKeys, useGoals, useCreateGoal } from './queries'
import * as api from './api'
import { savingsKeys } from '../savings/queries'
vi.mock('./api')
function setup() {
  const client = createTestQueryClient()
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
describe('goals query behavior', () => {
  beforeEach(() => vi.resetAllMocks())
  it('loads data under the scoped cache key', async () => {
    vi.mocked(api.getGoals).mockResolvedValue([])
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useGoals('r'), {wrapper})
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getGoals).toHaveBeenCalledWith('r')
    expect(client.getQueryData(goalKeys.list('r'))).toEqual([])
    unmount()
    client.clear()
  })
  it('does not fetch with missing identifier', () => {
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useGoals(''), {wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getGoals).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
  it('invalidates affected caches on success', async () => {
    vi.mocked(api.createGoal).mockResolvedValue({id:'created'} as Awaited<ReturnType<typeof api.createGoal>>)
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateGoal(), {wrapper})
    await act(async () => { await result.current.mutateAsync({relationshipId:'r',values:{title:'Trip',category:'vacation'}}) })
    expect(invalidate).toHaveBeenCalledWith({queryKey:goalKeys.list('r')})
    expect(invalidate).toHaveBeenCalledWith({queryKey:savingsKeys.summary('r')})
    unmount()
    client.clear()
  })
  it('does not invalidate caches on failure', async () => {
    vi.mocked(api.createGoal).mockRejectedValue(new Error('denied'))
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateGoal(), {wrapper})
    await act(async () => { await expect(result.current.mutateAsync({relationshipId:'r',values:{title:'Trip',category:'vacation'}})).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
})
