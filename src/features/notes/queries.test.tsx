import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { notesKeys, useNotes, useCreateNote } from './queries'
import * as api from './api'
import { activitiesKeys } from '../activities/queries'
vi.mock('./api')
function setup() {
  const client = createTestQueryClient()
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
describe('notes query behavior', () => {
  beforeEach(() => vi.resetAllMocks())
  it('loads data under the scoped cache key', async () => {
    vi.mocked(api.getNotes).mockResolvedValue([])
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useNotes('r'), {wrapper})
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.getNotes).toHaveBeenCalledWith('r')
    expect(client.getQueryData(notesKeys.list('r'))).toEqual([])
    unmount()
    client.clear()
  })
  it('does not fetch with missing identifier', () => {
    const {client,wrapper} = setup()
    const {result,unmount} = renderHook(() => useNotes(''), {wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getNotes).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
  it('invalidates affected caches on success', async () => {
    vi.mocked(api.createNote).mockResolvedValue({id:'created'} as Awaited<ReturnType<typeof api.createNote>>)
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateNote('r'), {wrapper})
    await act(async () => { await result.current.mutateAsync({relationshipId:'r',values:{title:'Trip'}}) })
    expect(invalidate).toHaveBeenCalledWith({queryKey:notesKeys.list('r')})
    expect(invalidate).toHaveBeenCalledWith({queryKey:activitiesKeys.list('r')})
    unmount()
    client.clear()
  })
  it('does not invalidate caches on failure', async () => {
    vi.mocked(api.createNote).mockRejectedValue(new Error('denied'))
    const {client,wrapper} = setup()
    const invalidate = vi.spyOn(client,'invalidateQueries')
    const {result,unmount} = renderHook(() => useCreateNote('r'), {wrapper})
    await act(async () => { await expect(result.current.mutateAsync({relationshipId:'r',values:{title:'Trip'}})).rejects.toThrow('denied') })
    expect(invalidate).not.toHaveBeenCalled()
    unmount()
    client.clear()
  })
})
