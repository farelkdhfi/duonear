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
describe('share template API',()=>{
  it.each([null,{id:'s'}])('loads preference scoped to relationship',async data=>{
    const db=setup({'share_template_preferences.select':{data}})
    expect(await api.getTemplatePreference('r')).toEqual(data)
    expect(db.calls[0].filters).toEqual([['eq','relationship_id','r']])
  })
  it('propagates lookup failure',async()=>{
    setup({'share_template_preferences.select':{error:failure}})
    await expect(api.getTemplatePreference('r')).rejects.toEqual(failure)
  })
  it.each([false,true])('maps preference fields (custom=%s)',async custom=>{
    const db=setup({'share_template_preferences.upsert':{data:{id:'s'}}})
    const mode=custom?'custom':'preset'
    expect(await api.upsertTemplatePreference({relationshipId:'r',templateMode:mode,presetId:'sunset',...(custom?{customColorFrom:'#123456',customColorVia:'#234567',customColorTo:'#345678'}:{})})).toEqual({id:'s'})
    expect(db.calls[0].payload).toEqual({relationship_id:'r',template_mode:mode,preset_id:'sunset',custom_color_from:custom?'#123456':null,custom_color_via:custom?'#234567':null,custom_color_to:custom?'#345678':null})
  })
  it('propagates save failure',async()=>{
    setup({'share_template_preferences.upsert':{error:failure}})
    await expect(api.upsertTemplatePreference({relationshipId:'r',templateMode:'preset',presetId:'sunset'})).rejects.toEqual(failure)
  })
})
