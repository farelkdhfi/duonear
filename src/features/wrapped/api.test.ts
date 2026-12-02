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
describe("wrapped API", () => {
  it('calls get_mood_summary (getMoodSummary) with correct arguments', async () => {
    const db = setup({'rpc.get_mood_summary': {data:[]}})
    expect(await api.getMoodSummary("r")).toEqual([])
    expect(db.rpc).toHaveBeenCalledWith('get_mood_summary',{p_relationship_id:"r",p_since:"1900-01-01"})
  })
  it('propagates get_mood_summary failure', async () => {
    setup({'rpc.get_mood_summary': {error:failure}})
    await expect(api.getMoodSummary("r")).rejects.toEqual(failure)
  })
  it('calls get_mood_summary (getMoodSummary) with correct arguments', async () => {
    const db = setup({'rpc.get_mood_summary': {data:[]}})
    expect(await api.getMoodSummary("r","2026-01-01")).toEqual([])
    expect(db.rpc).toHaveBeenCalledWith('get_mood_summary',{p_relationship_id:"r",p_since:"2026-01-01"})
  })
  it('propagates get_mood_summary failure', async () => {
    setup({'rpc.get_mood_summary': {error:failure}})
    await expect(api.getMoodSummary("r","2026-01-01")).rejects.toEqual(failure)
  })
  it('scopes getCompletedMeetups to relationship', async () => {
    const db=setup({'meetup_countdowns.select':{data:{id:'fixture'}}})
    expect(await api.getCompletedMeetups('r')).toEqual({id:'fixture'})
    expect(db.calls[0].filters).toEqual([["eq","relationship_id","r"],["eq","is_completed",true]])
  })
  it('propagates getCompletedMeetups error', async () => {
    setup({'meetup_countdowns.select':{error:failure}})
    await expect(api.getCompletedMeetups('r')).rejects.toEqual(failure)
  })
  it('scopes getWrappedPreference to relationship', async () => {
    const db=setup({'wrapped_preferences.select':{data:{id:'fixture'}}})
    expect(await api.getWrappedPreference('r')).toEqual({id:'fixture'})
    expect(db.calls[0].filters).toEqual([["eq","relationship_id","r"]])
  })
  it('propagates getWrappedPreference error', async () => {
    setup({'wrapped_preferences.select':{error:failure}})
    await expect(api.getWrappedPreference('r')).rejects.toEqual(failure)
  })
  it('scopes getScreenTimeForWrapped to relationship', async () => {
    const db=setup({'screen_time_tracking.select':{data:{id:'fixture'}}})
    expect(await api.getScreenTimeForWrapped('r')).toEqual({id:'fixture'})
    expect(db.calls[0].filters).toEqual([["eq","relationship_id","r"]])
  })
  it('propagates getScreenTimeForWrapped error', async () => {
    setup({'screen_time_tracking.select':{error:failure}})
    await expect(api.getScreenTimeForWrapped('r')).rejects.toEqual(failure)
  })
  it.each([false,true])('maps wrapped preference fields (custom=%s)', async custom => {
    const input = {relationshipId:'r',templateId:'bold' as const,showMood:true,showMeetup:false,showGoals:true,showScreenTime:false,...(custom?{customColorPrimary:'#112233',customColorSecondary:'#445566'}:{})}
    const db=setup({'wrapped_preferences.upsert':{data:{id:'w'}}})
    expect(await api.upsertWrappedPreference(input)).toEqual({id:'w'})
    expect(db.calls[0].payload).toEqual({relationship_id:'r',template_id:'bold',show_mood:true,show_meetup:false,show_goals:true,show_screen_time:false,custom_color_primary:custom?'#112233':null,custom_color_secondary:custom?'#445566':null})
  })
  it('propagates preference save failure', async () => {
    setup({'wrapped_preferences.upsert':{error:failure}})
    await expect(api.upsertWrappedPreference({relationshipId:'r',templateId:'soft',showMood:true,showMeetup:true,showGoals:true,showScreenTime:true})).rejects.toEqual(failure)
  })
})
