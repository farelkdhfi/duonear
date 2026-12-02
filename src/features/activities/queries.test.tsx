import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/tests/helpers/render'
import * as api from './api'
import * as hooks from './queries'
vi.mock('./api')
const clients: ReturnType<typeof createTestQueryClient>[] = []
function setup() {
  const client = createTestQueryClient()
  clients.push(client)
  const wrapper = ({children}: {children:ReactNode}) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper}
}
beforeEach(()=>vi.resetAllMocks())
afterEach(()=>{clients.splice(0).forEach(c=>c.clear())})
import type { Activity } from './types'
const page = Array.from({length:30},(_,i):Activity=>({id:String(i),type:'goal_created',metadata:{},reference_id:null,created_at:new Date(Date.UTC(2026,0,31-i)).toISOString(),actor:{id:'u',display_name:null,username:null,avatar_url:null}}))
describe('activity pagination',()=>{
  it('fetches next page using last item cursor and stops at short page',async()=>{
    vi.mocked(api.getRelationshipActivities).mockResolvedValueOnce(page).mockResolvedValueOnce([])
    const {client,wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useRelationshipActivities('r'),{wrapper})
    await waitFor(()=>expect(result.current.isSuccess).toBe(true))
    expect(api.getRelationshipActivities).toHaveBeenNthCalledWith(1,{relationshipId:'r',before:undefined,limit:30})
    expect(result.current.hasNextPage).toBe(true)
    await act(async()=>{await result.current.fetchNextPage()})
    expect(api.getRelationshipActivities).toHaveBeenNthCalledWith(2,{relationshipId:'r',before:page[29].created_at,limit:30})
    await waitFor(()=>expect(result.current.hasNextPage).toBe(false))
    expect(client.getQueryData(hooks.activitiesKeys.list('r'))).toMatchObject({pages:[page,[]]})
    unmount()
  })
  it('does not fetch without relationship',()=>{
    const {wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useRelationshipActivities(''),{wrapper})
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.getRelationshipActivities).not.toHaveBeenCalled()
    unmount()
  })
})
