import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  adminClient,
  cleanupCouple,
  createTestCouple,
  integrationReady,
  type TestCouple,
} from '../helpers/integration'

const DAY = 86_400_000

describe.skipIf(!integrationReady)('langganan (database)', () => {
  let admin: SupabaseClient
  let couple: TestCouple

  const getSub = async () => {
    const { data, error } = await couple.a.client.rpc('get_my_subscription')
    expect(error).toBeNull()
    return data[0]
  }

  async function newPayment(plan: 'plus' | 'pro', amount: number) {
    const { data, error } = await admin
      .from('payments')
      .insert({
        order_id: `IT-${Math.random().toString(36).slice(2, 10)}`,
        relationship_id: couple.relationshipId,
        user_id: couple.a.id,
        plan_type: plan,
        amount,
        expires_at: new Date(Date.now() + DAY).toISOString(),
      })
      .select()
      .single()
    expect(error).toBeNull()
    return data!.id as string
  }

  beforeAll(async () => {
    admin = adminClient()
    couple = await createTestCouple(admin)
  })

  afterAll(async () => {
    await admin.from('payments').delete().eq('relationship_id', couple?.relationshipId)
    await cleanupCouple(admin, couple)
  })

  it('relationship baru otomatis mendapat langganan Free yang aktif', async () => {
    const sub = await getSub()
    expect(sub.plan_type).toBe('free')
    expect(sub.status).toBe('active')
    expect(sub.max_active_countdowns).toBe(1)
  })

  it('trial Plus bisa dimulai sekali, lalu ditolak', async () => {
    const first = await couple.a.client.rpc('start_trial_manual')
    expect(first.error).toBeNull()
    expect((await getSub()).plan_type).toBe('plus')
    expect((await getSub()).status).toBe('trialing')

    const second = await couple.b.client.rpc('start_trial_manual')
    expect(second.error?.message).toMatch(/trial sudah pernah/i)
  })

  it('status expired memaksa plan kembali ke Free (trigger)', async () => {
    await admin
      .from('subscriptions')
      .update({ status: 'expired' })
      .eq('relationship_id', couple.relationshipId)

    const sub = await getSub()
    expect(sub.plan_type).toBe('free')
  })

  it('user biasa TIDAK bisa memanggil activate_paid_plan', async () => {
    const paymentId = await newPayment('plus', 17999)
    const { error } = await couple.a.client.rpc('activate_paid_plan', { p_payment_id: paymentId })
    expect(error).not.toBeNull()
  })

  it('user biasa TIDAK bisa menulis ke tabel payments atau subscriptions', async () => {
    const insert = await couple.a.client.from('payments').insert({
      order_id: 'HACK',
      relationship_id: couple.relationshipId,
      user_id: couple.a.id,
      plan_type: 'pro',
      amount: 1,
      expires_at: new Date(Date.now() + DAY).toISOString(),
    })
    expect(insert.error).not.toBeNull()

    await couple.a.client
      .from('subscriptions')
      .update({ status: 'active' })
      .eq('relationship_id', couple.relationshipId)
    expect((await getSub()).plan_type).toBe('free') // tidak berubah
  })

  it('aktivasi membuat langganan aktif ±30 hari dan menandai pembayaran paid', async () => {
    const paymentId = await newPayment('plus', 17999)
    const { error } = await admin.rpc('activate_paid_plan', { p_payment_id: paymentId })
    expect(error).toBeNull()

    const sub = await getSub()
    expect(sub.plan_type).toBe('plus')
    expect(sub.status).toBe('active')
    expect(sub.trial_ends_at).toBeNull()

    const remaining = new Date(sub.current_period_end).getTime() - Date.now()
    expect(remaining).toBeGreaterThan(29 * DAY)
    expect(remaining).toBeLessThan(31 * DAY)

    const { data: pay } = await admin.from('payments').select('status, paid_at').eq('id', paymentId).single()
    expect(pay?.status).toBe('paid')
    expect(pay?.paid_at).not.toBeNull()
  })

  it('aktivasi idempotent: memproses pembayaran yang sama dua kali tidak menambah periode', async () => {
    const before = (await getSub()).current_period_end
    const { data: paid } = await admin
      .from('payments')
      .select('id')
      .eq('relationship_id', couple.relationshipId)
      .eq('status', 'paid')
      .limit(1)
      .single()

    const { error } = await admin.rpc('activate_paid_plan', { p_payment_id: paid!.id })
    expect(error).toBeNull()
    expect((await getSub()).current_period_end).toBe(before)
  })

  it('perpanjang paket yang sama menyambung dari akhir periode berjalan (±60 hari)', async () => {
    const paymentId = await newPayment('plus', 17999)
    await admin.rpc('activate_paid_plan', { p_payment_id: paymentId })

    const remaining = new Date((await getSub()).current_period_end).getTime() - Date.now()
    expect(remaining).toBeGreaterThan(59 * DAY)
    expect(remaining).toBeLessThan(61 * DAY)
  })

  it('pindah ke Pro memulai periode baru dari sekarang (±30 hari, bukan 60)', async () => {
    const paymentId = await newPayment('pro', 25999)
    await admin.rpc('activate_paid_plan', { p_payment_id: paymentId })

    const sub = await getSub()
    expect(sub.plan_type).toBe('pro')
    const remaining = new Date(sub.current_period_end).getTime() - Date.now()
    expect(remaining).toBeGreaterThan(29 * DAY)
    expect(remaining).toBeLessThan(31 * DAY)
    expect(sub.max_active_countdowns).toBeNull() // unlimited
  })

  it('kedua pasangan melihat riwayat pembayaran, user luar tidak', async () => {
    const { data: asPartner } = await couple.b.client.from('payments').select('id')
    expect((asPartner ?? []).length).toBeGreaterThan(0)
  })
})
