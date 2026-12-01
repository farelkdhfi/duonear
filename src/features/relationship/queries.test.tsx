import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import { relationshipKeys, useMyRelationship, useMyRelationshipDetails, usePartnerName, useUpdateRelationship, useDeleteMyRelationship, useCancelPendingRelationship } from './queries'
const mocks = vi.hoisted(() => ({ getMyRelationship: vi.fn(), getMyRelationshipDetails: vi.fn(), getPartnerName: vi.fn(), updateRelationship: vi.fn(), deleteMyRelationship: vi.fn(), cancelPendingRelationship: vi.fn(), replace: vi.fn(), refresh: vi.fn() }))
vi.mock('./api', () => ({ getMyRelationship: mocks.getMyRelationship, getMyRelationshipDetails: mocks.getMyRelationshipDetails, getPartnerName: mocks.getPartnerName, updateRelationship: mocks.updateRelationship, deleteMyRelationship: mocks.deleteMyRelationship, cancelPendingRelationship: mocks.cancelPendingRelationship }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }) }))
function setup() { const client = createTestQueryClient(); const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>; return { client, wrapper } }
describe('Relationship queries', () => {
  beforeEach(() => { vi.resetAllMocks() })
  it('uses distinct stable cache keys', () => expect([relationshipKeys.mine(), relationshipKeys.details(), relationshipKeys.partner()]).toEqual([['relationship', 'mine'], ['relationship', 'details'], ['relationship', 'partner']]))
  it('fetches own relationship', async () => { const { wrapper } = setup(); mocks.getMyRelationship.mockResolvedValue({ relationship_id: 'r' }); const { result } = renderHook(() => useMyRelationship(), { wrapper }); await waitFor(() => expect(result.current.isSuccess).toBe(true)); expect(result.current.data).toEqual({ relationship_id: 'r' }) })
  it('fetches details', async () => { const { wrapper } = setup(); mocks.getMyRelationshipDetails.mockResolvedValue({ members: [] }); const { result } = renderHook(() => useMyRelationshipDetails(), { wrapper }); await waitFor(() => expect(result.current.data).toEqual({ members: [] })) })
  it('fetches partner', async () => { const { wrapper } = setup(); mocks.getPartnerName.mockResolvedValue(null); const { result } = renderHook(() => usePartnerName(), { wrapper }); await waitFor(() => expect(result.current.isSuccess).toBe(true)); expect(result.current.data).toBeNull() })
  it('invalidates own and details on update', async () => { const { client, wrapper } = setup(); const invalidate = vi.spyOn(client, 'invalidateQueries'); mocks.updateRelationship.mockResolvedValue({ id: 'r' }); const { result } = renderHook(() => useUpdateRelationship(), { wrapper }); await act(async () => { await result.current.mutateAsync({ relationshipName: 'Test' }) }); expect(invalidate).toHaveBeenCalledWith({ queryKey: relationshipKeys.mine() }); expect(invalidate).toHaveBeenCalledWith({ queryKey: relationshipKeys.details() }) })
  it('clears stale relationship data and redirects on deletion', async () => { const { client, wrapper } = setup(); client.setQueryData(relationshipKeys.mine(), { id: 'r' }); mocks.deleteMyRelationship.mockResolvedValue(undefined); const { result } = renderHook(() => useDeleteMyRelationship(), { wrapper }); await act(async () => { await result.current.mutateAsync('Test') }); expect(client.getQueryData(relationshipKeys.mine())).toBeUndefined(); expect(mocks.replace).toHaveBeenCalledWith('/dashboard'); expect(mocks.refresh).toHaveBeenCalledOnce() })

  it('does not clear cache or redirect on deletion failure', async () => {
    const { client, wrapper } = setup()

    const clear = vi.spyOn(client, 'clear')

    client.setQueryData(
      relationshipKeys.mine(),
      { id: 'r' },
    )

    mocks.deleteMyRelationship.mockRejectedValue(
      new Error('denied'),
    )

    const { result } = renderHook(
      () => useDeleteMyRelationship(),
      { wrapper },
    )

    await act(async () => {
      await expect(
        result.current.mutateAsync('wrong'),
      ).rejects.toThrow('denied')
    })

    expect(clear).not.toHaveBeenCalled()

    expect(
      client.getQueryData(relationshipKeys.mine()),
    ).toEqual({ id: 'r' })

    expect(mocks.replace).not.toHaveBeenCalled()
    expect(mocks.refresh).not.toHaveBeenCalled()
  })

  it('invalidates all queries and refreshes after pending cancellation', async () => { const { client, wrapper } = setup(); const invalidate = vi.spyOn(client, 'invalidateQueries'); mocks.cancelPendingRelationship.mockResolvedValue(undefined); const { result } = renderHook(() => useCancelPendingRelationship(), { wrapper }); await act(async () => { await result.current.mutateAsync() }); expect(invalidate).toHaveBeenCalledWith(); expect(mocks.refresh).toHaveBeenCalledOnce() })
})
