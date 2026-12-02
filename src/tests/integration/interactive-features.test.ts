import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, type TestCouple } from '../helpers/integration'
describe('Interactive features: database access', () => {
  const admin = adminClient()
  let couple: TestCouple
  let outsider: TestCouple
  let countdownId: string
  let notificationId: string
  let activityId: string
  beforeAll(async () => {
    couple = await createTestCouple(admin)
    outsider = await createTestCouple(admin)
    const { data: c, error: ce } = await couple.a.client.from('meetup_countdowns').insert({ relationship_id: couple.relationshipId, created_by: couple.a.id, title: 'IT meetup', meetup_date: '2027-01-01T00:00:00Z' }).select('id').single()
    if (ce || !c) throw new Error(`countdown fixture: ${ce?.message}`)
    countdownId = c.id
    const { data: n, error: ne } = await admin.from('notifications').insert({ relationship_id: couple.relationshipId, recipient_id: couple.a.id, type: 'qna_waiting_answer', title: 'IT notification' }).select('id').single()
    if (ne || !n) throw new Error(`notification fixture: ${ne?.message}`)
    notificationId = n.id
    const { data: a, error: ae } = await admin.from('activities').insert({ relationship_id: couple.relationshipId, actor_id: couple.a.id, type: 'goal_created', metadata: {} }).select('id').single()
    if (ae || !a) throw new Error(`activity fixture: ${ae?.message}`)
    activityId = a.id
  })
  afterAll(async () => {
    if (notificationId) expect((await admin.from('notifications').delete().eq('id', notificationId)).error).toBeNull()
    if (activityId) expect((await admin.from('activities').delete().eq('id', activityId)).error).toBeNull()
    if (countdownId) expect((await admin.from('meetup_countdowns').delete().eq('id', countdownId)).error).toBeNull()
    await cleanupCouple(admin, outsider)
    await cleanupCouple(admin, couple)
  })
  it('partner sees countdown, unrelated user cannot', async () => {
    const allowed = await couple.b.client.from('meetup_countdowns').select('id').eq('id', countdownId)
    expect(allowed.error).toBeNull()
    expect(allowed.data).toEqual([{ id: countdownId }])
    const denied = await outsider.a.client.from('meetup_countdowns').select('id').eq('id', countdownId)
    expect(denied.error).toBeNull()
    expect(denied.data).toEqual([])
  })
  it('unrelated user cannot modify countdown', async () => {
    const changed = await outsider.a.client.from('meetup_countdowns').update({ title: 'unauthorized' }).eq('id', countdownId).select('id')
    if (!changed.error) expect(changed.data).toEqual([])
    const actual = await admin.from('meetup_countdowns').select('title').eq('id', countdownId).single()
    expect(actual.error).toBeNull()
    expect(actual.data?.title).toBe('IT meetup')
  })
  it('partner can complete countdown', async () => {
    const result = await couple.b.client.from('meetup_countdowns').update({ is_completed: true, completed_at: new Date().toISOString() }).eq('id', countdownId).select('is_completed').single()
    expect(result.error).toBeNull()
    expect(result.data?.is_completed).toBe(true)
  })
  it('activity RPC isolates relationships', async () => {
    const args = { p_relationship_id: couple.relationshipId }
    const allowed = await couple.b.client.rpc('get_relationship_activities', args)
    expect(allowed.error).toBeNull()
    expect(allowed.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: activityId })]))
    const denied = await outsider.a.client.rpc('get_relationship_activities', args)
    expect(denied.error).toBeNull()
    expect(denied.data).toEqual([])
  })
  it('activity RPC respects pagination limit', async () => {
    const fixtures = Array.from({ length: 5 }, (_, i) => ({
      relationship_id: couple.relationshipId,
      actor_id: couple.a.id,
      type: 'goal_created',
      metadata: {},
      created_at: new Date(
        Date.now() + (i + 1) * 1000,
      ).toISOString(),
    }))

    const { data: inserted, error: insertError } = await admin
      .from('activities')
      .insert(fixtures)
      .select('id, created_at')

    if (insertError || !inserted) {
      throw new Error(
        `Pagination fixture failed: ${insertError?.message}`,
      )
    }

    try {
      const { data, error } = await couple.a.client.rpc(
        'get_relationship_activities',
        {
          p_relationship_id: couple.relationshipId,
          p_limit: 2,
        },
      )

      expect(error).toBeNull()
      expect(Array.isArray(data)).toBe(true)
      expect(data).toHaveLength(2)

      const expectedIds = [...inserted]
        .sort((a, b) =>
          b.created_at.localeCompare(a.created_at),
        )
        .slice(0, 2)
        .map((activity) => activity.id)

      expect(data.map((activity: { id: string }) => activity.id))
        .toEqual(expectedIds)
    } finally {
      const { error } = await admin
        .from('activities')
        .delete()
        .in('id', inserted.map((activity) => activity.id))

      expect(error).toBeNull()
    }
  })
  it('notification list is private even from partner', async () => {
    const allowed = await couple.a.client.rpc('get_my_notifications')
    expect(allowed.error).toBeNull()
    expect(allowed.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: notificationId })]))
    const denied = await couple.b.client.rpc('get_my_notifications')
    expect(denied.error).toBeNull()
    expect(denied.data).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: notificationId })]))
  })
  it('partner cannot mark another user notification read', async () => {
    const result = await couple.b.client.rpc('mark_notification_read', { p_notification_id: notificationId })
    expect(result.error).toBeNull()
    const actual = await admin.from('notifications').select('is_read').eq('id', notificationId).single()
    expect(actual.error).toBeNull()
    expect(actual.data?.is_read).toBe(false)
  })
  it('recipient can mark notification read and reduce unread count', async () => {
    const before = await couple.a.client.rpc('get_unread_notification_count')
    expect(before.error).toBeNull()
    const result = await couple.a.client.rpc('mark_notification_read', { p_notification_id: notificationId })
    expect(result.error).toBeNull()
    const actual = await admin.from('notifications').select('is_read').eq('id', notificationId).single()
    expect(actual.error).toBeNull()
    expect(actual.data?.is_read).toBe(true)
    const after = await couple.a.client.rpc('get_unread_notification_count')
    expect(after.error).toBeNull()
    expect(Number(after.data)).toBe(Number(before.data) - 1)
  })
})
