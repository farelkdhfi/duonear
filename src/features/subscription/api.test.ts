import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'
const mock = vi.hoisted(() => ({ db: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  rpc: (...args: unknown[]) => mock.db().rpc(...args),
  from: (...args: unknown[]) => mock.db().from(...args),
}) }))
import * as api from './api'
const failure = { message: 'database failure' }
function setup(config: FakeSupabaseConfig = {}) {
  const db = createFakeSupabase(config)
  mock.db.mockReturnValue(db)
  return db
}
beforeEach(() => mock.db.mockReset())
describe("subscription API", () => {
  it('calls get_my_subscription (getMySubscription) with correct arguments', async () => {
    const db = setup({'rpc.get_my_subscription': {data:[{id:"s"}]}})
    expect(await api.getMySubscription()).toEqual({id:"s"})
    expect(db.rpc).toHaveBeenCalledWith('get_my_subscription')
  })
  it('propagates get_my_subscription failure', async () => {
    setup({'rpc.get_my_subscription': {error:failure}})
    await expect(api.getMySubscription()).rejects.toEqual(failure)
  })
  it('calls activate_plan_manual (activatePlanManual) with correct arguments', async () => {
    const db = setup({'rpc.activate_plan_manual': {data:{id:"s"}}})
    expect(await api.activatePlanManual("plus")).toEqual({id:"s"})
    expect(db.rpc).toHaveBeenCalledWith('activate_plan_manual',{p_plan_type:"plus",p_duration_days:30})
  })
  it('propagates activate_plan_manual failure', async () => {
    setup({'rpc.activate_plan_manual': {error:failure}})
    await expect(api.activatePlanManual("plus")).rejects.toEqual(failure)
  })
  it('calls activate_plan_manual (activatePlanManual) with correct arguments', async () => {
    const db = setup({'rpc.activate_plan_manual': {data:{id:"s"}}})
    expect(await api.activatePlanManual("pro",7)).toEqual({id:"s"})
    expect(db.rpc).toHaveBeenCalledWith('activate_plan_manual',{p_plan_type:"pro",p_duration_days:7})
  })
  it('propagates activate_plan_manual failure', async () => {
    setup({'rpc.activate_plan_manual': {error:failure}})
    await expect(api.activatePlanManual("pro",7)).rejects.toEqual(failure)
  })
  it('calls start_trial_manual (startTrialManual) with correct arguments', async () => {
    const db = setup({'rpc.start_trial_manual': {data:{id:"s"}}})
    expect(await api.startTrialManual()).toEqual({id:"s"})
    expect(db.rpc).toHaveBeenCalledWith('start_trial_manual')
  })
  it('propagates start_trial_manual failure', async () => {
    setup({'rpc.start_trial_manual': {error:failure}})
    await expect(api.startTrialManual()).rejects.toEqual(failure)
  })
  it('calls mark_trial_modal_seen (markTrialModalSeen) with correct arguments', async () => {
    const db = setup({'rpc.mark_trial_modal_seen': {data:null}})
    expect(await api.markTrialModalSeen()).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('mark_trial_modal_seen')
  })
  it('propagates mark_trial_modal_seen failure', async () => {
    setup({'rpc.mark_trial_modal_seen': {error:failure}})
    await expect(api.markTrialModalSeen()).rejects.toEqual(failure)
  })
  it('calls mark_expiry_warning_shown (markExpiryWarningShown) with correct arguments', async () => {
    const db = setup({'rpc.mark_expiry_warning_shown': {data:null}})
    expect(await api.markExpiryWarningShown()).toEqual(undefined)
    expect(db.rpc).toHaveBeenCalledWith('mark_expiry_warning_shown')
  })
  it('propagates mark_expiry_warning_shown failure', async () => {
    setup({'rpc.mark_expiry_warning_shown': {error:failure}})
    await expect(api.markExpiryWarningShown()).rejects.toEqual(failure)
  })
  it('calls get_debate_rooms_created_this_month (getDebateRoomsCreatedThisMonth) with correct arguments', async () => {
    const db = setup({'rpc.get_debate_rooms_created_this_month': {data:3}})
    expect(await api.getDebateRoomsCreatedThisMonth("r")).toEqual(3)
    expect(db.rpc).toHaveBeenCalledWith('get_debate_rooms_created_this_month',{p_relationship_id:"r"})
  })
  it('propagates get_debate_rooms_created_this_month failure', async () => {
    setup({'rpc.get_debate_rooms_created_this_month': {error:failure}})
    await expect(api.getDebateRoomsCreatedThisMonth("r")).rejects.toEqual(failure)
  })
  it.each([null, []])('returns null without subscription', async data => {
    setup({'rpc.get_my_subscription': {data}})
    expect(await api.getMySubscription()).toBeNull()
  })
})
