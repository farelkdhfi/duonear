import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, createTestCouple, createTestUser, cleanupCouple, type TestCouple, type TestUser } from '../helpers/integration'
describe('personalization database boundaries', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let outsider: TestUser
  beforeAll(async () => {
    admin = adminClient(); couple = await createTestCouple(admin); outsider = await createTestUser(admin, 'outsider')
  })
  afterAll(async () => {
    await cleanupCouple(admin, couple)
    if (outsider) await admin.auth.admin.deleteUser(outsider.id)
  })
  it('accumulates screen time for both partners', async () => {
    const before = await couple.a.client.rpc('get_my_screen_time')
    expect(before.error).toBeNull()
    const baseline = before.data?.total_seconds ?? 0
    const first = await couple.a.client.rpc('add_screen_time', { p_seconds: 20 })
    expect(first.error).toBeNull(); expect(first.data.total_seconds).toBe(baseline + 20)
    const second = await couple.b.client.rpc('add_screen_time', { p_seconds: 30 })
    expect(second.error).toBeNull(); expect(second.data.total_seconds).toBe(baseline + 50)
    const read = await couple.a.client.rpc('get_my_screen_time')
    expect(read.error).toBeNull(); expect(read.data.total_seconds).toBe(baseline + 50)
  })
  it.each([0, -1, 61])('rejects invalid seconds %s without changing counter', async seconds => {
    const before = await couple.a.client.rpc('get_my_screen_time')
    expect(before.error).toBeNull()
    const result = await couple.a.client.rpc('add_screen_time', { p_seconds: seconds })
    expect(result.error?.message).toMatch(/Invalid seconds value/i)
    const after = await couple.a.client.rpc('get_my_screen_time')
    expect(after.error).toBeNull(); expect(after.data).toEqual(before.data)
  })
  it('rejects tracking without relationship', async () => {
    const result = await outsider.client.rpc('add_screen_time', { p_seconds: 20 })
    expect(result.error?.message).toMatch(/not part of any relationship/i)
  })
  it('rejects invalid theme', async () => {
    const result = await couple.a.client.rpc('set_screen_time_icon_theme', { p_theme: 'invalid' })
    expect(result.error?.message).toMatch(/Invalid theme/i)
  })
  it('hides screen time from outsider', async () => {
    const own = await couple.a.client.from('screen_time_tracking').select('id').eq('relationship_id', couple.relationshipId)
    expect(own.error).toBeNull(); expect(own.data).toHaveLength(1)
    const other = await outsider.client.from('screen_time_tracking').select('id').eq('relationship_id', couple.relationshipId)
    expect(other.error).toBeNull(); expect(other.data).toEqual([])
  })
  it.each(['share_template_preferences', 'wrapped_preferences'])('isolates %s preferences', async table => {
    const created = await couple.a.client.from(table).upsert({ relationship_id: couple.relationshipId }, { onConflict: 'relationship_id' }).select('id').single()
    expect(created.error).toBeNull()
    const partner = await couple.b.client.from(table).select('id').eq('relationship_id', couple.relationshipId)
    expect(partner.error).toBeNull(); expect(partner.data).toEqual([{ id: created.data?.id }])
    const other = await outsider.client.from(table).select('id').eq('relationship_id', couple.relationshipId)
    expect(other.error).toBeNull(); expect(other.data).toEqual([])
    const write = await outsider.client.from(table).upsert({ relationship_id: couple.relationshipId }, { onConflict: 'relationship_id' })
    expect(write.error?.code).toBe('42501')
  })

  it('rejects premium share template for free plan', async () => {
    const { error } = await couple.a.client
      .from('share_template_preferences')
      .upsert(
        {
          relationship_id: couple.relationshipId,
          template_mode: 'preset',
          preset_id: 'ocean',
        },
        { onConflict: 'relationship_id' },
      )

    expect(error?.code).toBe('42501')
  })

  it('rejects custom share colors for free plan', async () => {
    const { error } = await couple.a.client
      .from('share_template_preferences')
      .upsert(
        {
          relationship_id: couple.relationshipId,
          template_mode: 'custom',
          custom_color_from: '#112233',
          custom_color_via: '#445566',
          custom_color_to: '#778899',
        },
        { onConflict: 'relationship_id' },
      )

    expect(error?.code).toBe('42501')
  })

  it.each(['minimal', 'noir', 'bloom', 'night'])(
    'rejects premium wrapped template %s for free plan',
    async (templateId) => {
      const { error } = await couple.a.client
        .from('wrapped_preferences')
        .upsert(
          {
            relationship_id: couple.relationshipId,
            template_id: templateId,
          },
          { onConflict: 'relationship_id' },
        )

      expect(error?.code).toBe('42501')
    },
  )

  it('rejects custom wrapped colors for free plan', async () => {
    const { error } = await couple.a.client
      .from('wrapped_preferences')
      .upsert(
        {
          relationship_id: couple.relationshipId,
          template_id: 'bold',
          custom_color_primary: '#112233',
          custom_color_secondary: '#445566',
        },
        { onConflict: 'relationship_id' },
      )

    expect(error?.code).toBe('42501')
  })

  async function setTestPlan(
    plan: 'free' | 'plus' | 'pro',
    status: 'active' | 'trialing' = 'active',
    expired = false,
  ) {
    const { data, error } = await admin
      .from('subscription_plans')
      .select('id')
      .eq('plan_type', plan)
      .single()

    expect(error).toBeNull()

    const end = new Date(
      Date.now() + (expired ? -1 : 1) * 86_400_000,
    ).toISOString()

    const result = await admin
      .from('subscriptions')
      .update({
        plan_id: data!.id,
        status,
        current_period_end:
          status === 'active' && plan !== 'free' ? end : null,
        trial_ends_at:
          status === 'trialing' ? end : null,
      })
      .eq('relationship_id', couple.relationshipId)
      .select('id')
      .single()

    expect(result.error).toBeNull()
  }

  describe('valid subscription entitlements', () => {
    beforeAll(async () => {
      await setTestPlan('plus')
    })

    it.each(['ocean', 'forest', 'midnight'])(
      'allows Plus share template %s',
      async presetId => {
        const { error } = await couple.a.client
          .from('share_template_preferences')
          .upsert({
            relationship_id: couple.relationshipId,
            template_mode: 'preset',
            preset_id: presetId,
            custom_color_from: null,
            custom_color_via: null,
            custom_color_to: null,
          }, { onConflict: 'relationship_id' })

        expect(error).toBeNull()
      },
    )

    it('allows Plus custom share colors', async () => {
      const { error } = await couple.a.client
        .from('share_template_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_mode: 'custom',
          preset_id: 'sunset',
          custom_color_from: '#112233',
          custom_color_via: '#445566',
          custom_color_to: '#778899',
        }, { onConflict: 'relationship_id' })

      expect(error).toBeNull()
    })

    it.each(['minimal', 'noir', 'bloom'])(
      'allows Plus wrapped template %s',
      async templateId => {
        const { error } = await couple.a.client
          .from('wrapped_preferences')
          .upsert({
            relationship_id: couple.relationshipId,
            template_id: templateId,
            custom_color_primary: null,
            custom_color_secondary: null,
          }, { onConflict: 'relationship_id' })

        expect(error).toBeNull()
      },
    )

    it('allows Plus custom Bold colors', async () => {
      const { error } = await couple.a.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'bold',
          custom_color_primary: '#112233',
          custom_color_secondary: '#445566',
        }, { onConflict: 'relationship_id' })

      expect(error).toBeNull()
    })

    it('allows Pro to save Night template', async () => {
      await setTestPlan('pro')

      const { error } = await couple.a.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'night',
          custom_color_primary: null,
          custom_color_secondary: null,
        }, { onConflict: 'relationship_id' })

      expect(error).toBeNull()
    })

    it('shares Plus trial entitlement with both partners', async () => {
      await setTestPlan('plus', 'trialing')

      const { error } = await couple.b.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'minimal',
          custom_color_primary: null,
          custom_color_secondary: null,
        }, { onConflict: 'relationship_id' })

      expect(error).toBeNull()
    })

    it('allows returning to free preferences after expiry', async () => {
      await setTestPlan('plus', 'active', true)

      const share = await couple.a.client
        .from('share_template_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_mode: 'preset',
          preset_id: 'sunset',
          custom_color_from: null,
          custom_color_via: null,
          custom_color_to: null,
        }, { onConflict: 'relationship_id' })

      expect(share.error).toBeNull()

      const wrapped = await couple.b.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'soft',
          custom_color_primary: null,
          custom_color_secondary: null,
        }, { onConflict: 'relationship_id' })

      expect(wrapped.error).toBeNull()
    })

    afterAll(async () => {
      await setTestPlan('free')
    })
  })

    describe('subscription entitlement boundaries', () => {
    it('rejects Pro-exclusive Night template for Plus', async () => {
      await setTestPlan('plus')

      const { error } = await couple.a.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'night',
          custom_color_primary: null,
          custom_color_secondary: null,
        }, { onConflict: 'relationship_id' })

      expect(error?.code).toBe('42501')
    })

    it('rejects Night template during Plus trial', async () => {
      await setTestPlan('plus', 'trialing')

      const { error } = await couple.b.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'night',
        }, { onConflict: 'relationship_id' })

      expect(error?.code).toBe('42501')
    })

    it.each([
      'active',
      'trialing',
    ] as const)(
      'rejects premium preferences after %s subscription expires',
      async status => {
        await setTestPlan('plus', status, true)

        const share = await couple.a.client
          .from('share_template_preferences')
          .upsert({
            relationship_id: couple.relationshipId,
            template_mode: 'preset',
            preset_id: 'ocean',
          }, { onConflict: 'relationship_id' })

        expect(share.error?.code).toBe('42501')

        const wrapped = await couple.b.client
          .from('wrapped_preferences')
          .upsert({
            relationship_id: couple.relationshipId,
            template_id: 'minimal',
          }, { onConflict: 'relationship_id' })

        expect(wrapped.error?.code).toBe('42501')
      },
    )

    it('preserves existing preferences after a rejected update', async () => {
      await setTestPlan('free')

      const before = await couple.a.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'soft',
          custom_color_primary: null,
          custom_color_secondary: null,
        }, { onConflict: 'relationship_id' })
        .select()
        .single()

      expect(before.error).toBeNull()

      const rejected = await couple.a.client
        .from('wrapped_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_id: 'night',
        }, { onConflict: 'relationship_id' })

      expect(rejected.error?.code).toBe('42501')

      const after = await couple.a.client
        .from('wrapped_preferences')
        .select('*')
        .eq('relationship_id', couple.relationshipId)
        .single()

      expect(after.error).toBeNull()
      expect(after.data).toEqual(before.data)
    })

    it('restores premium access after subscription renewal', async () => {
      await setTestPlan('plus', 'active', true)

      const expired = await couple.a.client
        .from('share_template_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_mode: 'preset',
          preset_id: 'forest',
        }, { onConflict: 'relationship_id' })

      expect(expired.error?.code).toBe('42501')

      await setTestPlan('plus')

      const renewed = await couple.a.client
        .from('share_template_preferences')
        .upsert({
          relationship_id: couple.relationshipId,
          template_mode: 'preset',
          preset_id: 'forest',
        }, { onConflict: 'relationship_id' })

      expect(renewed.error).toBeNull()
    })

    afterAll(async () => {
      await setTestPlan('free')
    })
  })
})
