import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./api',()=>({getMySubscription:vi.fn(),getDebateRoomsCreatedThisMonth:vi.fn(),activatePlanManual:vi.fn(),startTrialManual:vi.fn(),markTrialModalSeen:vi.fn(),markExpiryWarningShown:vi.fn()}))
import * as api from './api'
import * as hooks from './queries'
const sub: Awaited<ReturnType<typeof api.activatePlanManual>> = {subscription_id:'s',relationship_id:'r',status:'active',plan_type:'plus',plan_name:'Plus',trial_ends_at:null,current_period_end:'2026-12-31',max_debate_messages_per_room:20,max_debate_rooms_per_month:10,max_active_countdowns:5,max_mood_edits_per_day:10,can_customize_share_template:true,trial_modal_seen:false,has_used_trial:false,expiry_warning_shown_at:null}
function setup(){
  const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity},mutations:{retry:false}}})
  const wrapper=({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>
  return {client,wrapper,invalidate:vi.spyOn(client,'invalidateQueries')}
}
describe("subscription query behavior",()=>{
  it('useMySubscription loads scoped cache',async()=>{
    vi.mocked(api.getMySubscription).mockResolvedValue(sub)
    const {client,wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMySubscription(),{wrapper})
    try {
      await waitFor(()=>expect(result.current.isSuccess).toBe(true))
      expect(api.getMySubscription).toHaveBeenCalledWith(expect.objectContaining({queryKey:["subscription","mine"]}))
      expect(client.getQueryData(["subscription","mine"])).toEqual(sub)
    } finally {unmount();client.clear()}
  })
  it('useDebateRoomsCreatedThisMonth loads scoped cache',async()=>{
    vi.mocked(api.getDebateRoomsCreatedThisMonth).mockResolvedValue(2)
    const {client,wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useDebateRoomsCreatedThisMonth("r"),{wrapper})
    try {
      await waitFor(()=>expect(result.current.isSuccess).toBe(true))
      expect(api.getDebateRoomsCreatedThisMonth).toHaveBeenCalledWith("r")
      expect(client.getQueryData(["subscription","debate-rooms-this-month","r"])).toEqual(2)
    } finally {unmount();client.clear()}
  })
  it('useDebateRoomsCreatedThisMonth skips missing relationship',()=>{
    vi.mocked(api.getDebateRoomsCreatedThisMonth).mockClear()
    const {client,wrapper}=setup()
    const {result,unmount}=renderHook(()=>hooks.useDebateRoomsCreatedThisMonth(undefined),{wrapper})
    try {expect(result.current.fetchStatus).toBe('idle');expect(api.getDebateRoomsCreatedThisMonth).not.toHaveBeenCalled()}
    finally {unmount();client.clear()}
  })
  it('useActivatePlanManual invalidates after success',async()=>{
    vi.mocked(api.activatePlanManual).mockResolvedValue(sub)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useActivatePlanManual(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync({planType:"plus" as const,durationDays:7})})
      expect(api.activatePlanManual).toHaveBeenCalledWith("plus",7)
      expect(invalidate).toHaveBeenCalledWith({queryKey:["subscription","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useActivatePlanManual does not invalidate after failure',async()=>{
    vi.mocked(api.activatePlanManual).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useActivatePlanManual(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync({planType:"plus" as const,durationDays:7})).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
  it('useStartTrialManual invalidates after success',async()=>{
    vi.mocked(api.startTrialManual).mockResolvedValue(sub)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useStartTrialManual(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync(undefined)})
      expect(api.startTrialManual).toHaveBeenCalledTimes(1)
      expect(invalidate).toHaveBeenCalledWith({queryKey:["subscription","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useStartTrialManual does not invalidate after failure',async()=>{
    vi.mocked(api.startTrialManual).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useStartTrialManual(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync(undefined)).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
  it('useMarkTrialModalSeen invalidates after success',async()=>{
    vi.mocked(api.markTrialModalSeen).mockResolvedValue(undefined)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMarkTrialModalSeen(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync(undefined)})
      expect(api.markTrialModalSeen).toHaveBeenCalledTimes(1)
      expect(invalidate).toHaveBeenCalledWith({queryKey:["subscription","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useMarkTrialModalSeen does not invalidate after failure',async()=>{
    vi.mocked(api.markTrialModalSeen).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMarkTrialModalSeen(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync(undefined)).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
  it('useMarkExpiryWarningShown invalidates after success',async()=>{
    vi.mocked(api.markExpiryWarningShown).mockResolvedValue(undefined)
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMarkExpiryWarningShown(),{wrapper})
    try {
      await act(async()=>{await result.current.mutateAsync(undefined)})
      expect(api.markExpiryWarningShown).toHaveBeenCalledTimes(1)
      expect(invalidate).toHaveBeenCalledWith({queryKey:["subscription","mine"]})
    } finally {unmount();client.clear()}
  })
  it('useMarkExpiryWarningShown does not invalidate after failure',async()=>{
    vi.mocked(api.markExpiryWarningShown).mockRejectedValue(new Error('failed'))
    const {client,wrapper,invalidate}=setup()
    const {result,unmount}=renderHook(()=>hooks.useMarkExpiryWarningShown(),{wrapper})
    try {
      await act(async()=>{await expect(result.current.mutateAsync(undefined)).rejects.toThrow('failed')})
      expect(invalidate).not.toHaveBeenCalled()
    } finally {unmount();client.clear()}
  })
})
