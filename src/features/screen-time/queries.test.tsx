import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api',()=>({getMyScreenTime:vi.fn(),addScreenTime:vi.fn(),setScreenTimeIconTheme:vi.fn()}))
import * as api from './api'
import * as hooks from './queries'
const tracking: Awaited<ReturnType<typeof api.addScreenTime>> = {id:'s',relationship_id:'r',total_seconds:30,icon_theme:'moon'}
function setup(){
  const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity},mutations:{retry:false}}})
  const wrapper=({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper,invalidate:vi.spyOn(client,'invalidateQueries')}
}
describe("screen-time query behavior",()=>{
  it('useMyScreenTime loads scoped cache',async()=>{
    vi.mocked(api.getMyScreenTime).mockResolvedValue(tracking)
    const {client,wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMyScreenTime(),{wrapper})
    try {
      await waitFor(()=>expect(result.current.isSuccess).toBe(true))
      expect(api.getMyScreenTime).toHaveBeenCalledWith(expect.objectContaining({queryKey:["screen-time","mine"]}))
      expect(client.getQueryData(["screen-time","mine"])).toEqual(tracking)
    } finally {unmount();client.clear()}
  })
  it('useAddScreenTime invalidates after success',async()=>{
    vi.mocked(api.addScreenTime).mockResolvedValue(tracking)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useAddScreenTime(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync(30)})
      expect(api.addScreenTime).toHaveBeenCalledWith(30)
      expect(invalidate).toHaveBeenCalledWith({queryKey:["screen-time","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useAddScreenTime does not invalidate after failure',async()=>{
    vi.mocked(api.addScreenTime).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useAddScreenTime(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync(30)).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
  it('useSetScreenTimeIconTheme invalidates after success',async()=>{
    vi.mocked(api.setScreenTimeIconTheme).mockResolvedValue(tracking)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useSetScreenTimeIconTheme(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync("moon")})
      expect(api.setScreenTimeIconTheme).toHaveBeenCalledWith("moon")
      expect(invalidate).toHaveBeenCalledWith({queryKey:["screen-time","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useSetScreenTimeIconTheme does not invalidate after failure',async()=>{
    vi.mocked(api.setScreenTimeIconTheme).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useSetScreenTimeIconTheme(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync("moon")).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
})
