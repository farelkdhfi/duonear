import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { plannerKeys, usePlannerEvents, useCreatePlannerEvent } from './queries'
import * as api from './api'

vi.mock('./api')
function setup() {
  const client = createTestQueryClient()
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
describe('planner query behavior', () => {
  beforeEach(() => vi.resetAllMocks())
  it('loads data under the scoped cache key', async () => {
    vi.mocked(api.getPlannerEvents).mockResolvedValue([])
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => usePlannerEvents('r'), {wrapper})
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getPlannerEvents).toHaveBeenCalledWith('r')
    expect(client.getQueryData(plannerKeys.relationship('r'))).toEqual([])
    unmount()
    client.clear()
  })
  it('does not fetch with missing identifier', () => {
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => usePlannerEvents(''), {wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getPlannerEvents).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
  it('invalidates affected caches on success', async () => {
    vi.mocked(api.createPlannerEvent).mockResolvedValue({id:'created'} as Awaited<ReturnType<typeof api.createPlannerEvent>>)
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreatePlannerEvent(), {wrapper})
    await act(async () => { await result.current.mutateAsync({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:true}}) })
    expect(invalidate).toHaveBeenCalledWith({queryKey:plannerKeys.relationship('r')})
    unmount()
    client.clear()
  })
  it('does not invalidate caches on failure', async () => {
    vi.mocked(api.createPlannerEvent).mockRejectedValue(new Error('denied'))
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreatePlannerEvent(), {wrapper})
    await act(async () => { await expect(result.current.mutateAsync({relationshipId:'r',values:{title:'Trip',category:'travel',eventDate:'2027-01-01',isAllDay:true}})).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
})
