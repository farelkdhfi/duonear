// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createFakeSupabase,
  callsFor,
  type Call,
  type FakeSupabaseConfig,
} from '@/tests/helpers/fake-supabase'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))
vi.mock('@/lib/mayar/client', () => ({ createMayarInvoice: vi.fn() }))
vi.mock('@/lib/payrecon/client', async (original) => ({
  ...(await original<typeof import('@/lib/payrecon/client')>()),
  createPayreconPayment: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createMayarInvoice } from '@/lib/mayar/client'
import { createPayreconPayment } from '@/lib/payrecon/client'
import { POST } from './route'

const USER = { id: 'user-1', email: 'tika@example.com' }

function request(body: unknown) {
  return new Request('http://localhost/api/payments/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function setup(
  adminConfig: FakeSupabaseConfig = {},
  user: typeof USER | null = USER,
) {
  vi.mocked(createClient).mockResolvedValue(createFakeSupabase({}, user) as never)

  const admin = createFakeSupabase(
    {
      'relationship_members.select': { data: { relationship_id: 'rel-1' } },
      'subscription_plans.select': { data: { price_monthly: 17999 } },
      'payments.select': { data: null },
      'payments.insert': { data: { id: 'pay-1' } },
      'profiles.select': { data: { display_name: 'Tika' } },
      ...adminConfig,
    },
    null,
  )
  vi.mocked(createAdminClient).mockReturnValue(admin as never)
  return admin
}

describe('POST /api/payments/create', () => {
  beforeEach(() => {
    vi.mocked(createMayarInvoice).mockReset()
    vi.mocked(createPayreconPayment).mockReset()
    vi.mocked(createMayarInvoice).mockResolvedValue({
      id: 'inv-1',
      transactionId: 'tx-1',
      link: 'https://mayar.id/pay/abc',
      expiredAt: 0,
    })
  })

  it('401 kalau belum login', async () => {
    setup({}, null)
    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))
    expect(res.status).toBe(401)
    expect(createMayarInvoice).not.toHaveBeenCalled()
  })

  it.each([['free'], ['premium'], [undefined], ['']])('400 untuk paket tidak valid (%s)', async (plan) => {
    setup()
    const res = await POST(request({ plan, phone: '081234567890' }))
    expect(res.status).toBe(400)
    expect(createMayarInvoice).not.toHaveBeenCalled()
  })

  it('400 untuk nomor HP tidak valid', async () => {
    setup()
    const res = await POST(request({ plan: 'plus', phone: '123' }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/nomor hp/i)
  })

  it('400 untuk body bukan JSON', async () => {
    setup()
    const res = await POST(request('bukan json'))
    expect(res.status).toBe(400)
  })

  it('400 kalau user belum punya relationship', async () => {
    setup({ 'relationship_members.select': { data: null } })
    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))
    expect(res.status).toBe(400)
  })

  it('409 kalau Pro masih aktif dan user membeli Plus', async () => {
    setup({
      'subscriptions.select': {
        data: {
          status: 'active',
          plan_id: 'plan-pro',
          current_period_end: new Date(Date.now() + 5 * 86_400_000).toISOString(),
        },
      },
      'subscription_plans.select': (call: Call) =>
        call.filters.some((f: unknown[]) => f[0] === 'eq' && f[1] === 'id')
          ? { data: { plan_type: 'pro' } }
          : { data: { price_monthly: 17999 } },
    })

    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))
    expect(res.status).toBe(409)
    expect(createMayarInvoice).not.toHaveBeenCalled()
  })

  it('membuat invoice dengan harga dari database, bukan dari client', async () => {
    const admin = setup()

    const res = await POST(
      request({ plan: 'plus', phone: '0812-3456-7890', amount: 1 /* upaya curang */ }),
    )

    expect(res.status).toBe(200)

    const args = vi.mocked(createMayarInvoice).mock.calls[0][0]
    expect(args.amount).toBe(17999)
    expect(args.mobile).toBe('081234567890')
    expect(args.email).toBe('tika@example.com')
    expect(args.name).toBe('Tika')
    expect(args.plan).toBe('plus')

    const insert = callsFor(admin, 'payments', 'insert')[0].payload as Record<string, unknown>
    expect(insert).toMatchObject({
      relationship_id: 'rel-1',
      user_id: 'user-1',
      plan_type: 'plus',
      amount: 17999,
      duration_days: 30,
    })
    expect(insert.order_id).toMatch(/^DNR-\d{8}-[0-9A-F]{8}$/)
  })

  it('mengembalikan link pembayaran dan menyimpan id invoice Mayar', async () => {
    const admin = setup()
    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))
    const json = await res.json()

    expect(json).toMatchObject({
      payment_url: 'https://mayar.id/pay/abc',
      amount: 17999,
      plan_type: 'plus',
    })
    expect(json.order_id).toMatch(/^DNR-/)

    const update = callsFor(admin, 'payments', 'update')[0].payload
    expect(update).toEqual({
      mayar_invoice_id: 'inv-1',
      mayar_transaction_id: 'tx-1',
      payment_url: 'https://mayar.id/pay/abc',
    })
  })

  it('memakai nama fallback kalau profil tidak punya display_name', async () => {
    setup({ 'profiles.select': { data: { display_name: null } } })
    await POST(request({ plan: 'pro', phone: '081234567890' }))
    expect(vi.mocked(createMayarInvoice).mock.calls[0][0].name).toBe('Pengguna DUONEAR')
  })

  it('memakai ulang pembayaran pending yang masih berlaku (tidak membuat invoice baru)', async () => {
    const existing = {
      order_id: 'DNR-EXISTING',
      payment_url: 'https://mayar.id/pay/old',
      expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      amount: 17999,
      plan_type: 'plus',
    }
    const admin = setup({ 'payments.select': { data: existing } })

    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))

    expect(await res.json()).toEqual(existing)
    expect(createMayarInvoice).not.toHaveBeenCalled()
    expect(callsFor(admin, 'payments', 'insert')).toHaveLength(0)
  })

  it('502 dan menandai pembayaran failed kalau Mayar error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(createMayarInvoice).mockRejectedValue(new Error('Mayar 429'))
    const admin = setup()

    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))

    expect(res.status).toBe(502)
    const updates = callsFor(admin, 'payments', 'update')
    expect(updates[0].payload).toEqual({ status: 'failed' })
  })

  it('500 kalau gagal menyimpan pesanan', async () => {
    setup({ 'payments.insert': { data: null, error: { message: 'db down' } } })
    const res = await POST(request({ plan: 'plus', phone: '081234567890' }))
    expect(res.status).toBe(500)
    expect(createMayarInvoice).not.toHaveBeenCalled()
  })

  it('does not involve PayRecon unless it is enabled', async () => {
    const admin = setup()
    await POST(request({ plan: 'plus', phone: '081234567890' }))
    expect(createPayreconPayment).not.toHaveBeenCalled()
    expect(callsFor(admin, 'payments', 'insert')[0].payload).not.toHaveProperty('provider')
  })

  describe('with PayRecon enabled', () => {
    const order = { plan: 'plus', phone: '081234567890' }
    const paymentUrl = 'https://mayar.id/pay/recon'

    beforeEach(() => {
      vi.stubEnv('PAYMENT_BACKEND', 'payrecon')
      vi.stubEnv('PAYRECON_URL', 'https://payrecon.test')
      vi.stubEnv('PAYRECON_API_KEY', 'key')
      vi.stubEnv('PAYRECON_SIGNING_SECRET', 'secret')
      vi.mocked(createPayreconPayment).mockResolvedValue({ kind: 'ready', paymentUrl })
    })
    afterEach(() => vi.unstubAllEnvs())

    it('registers the order with the price from the database and returns the link', async () => {
      const admin = setup()
      const res = await POST(request({ ...order, amount: 1 }))
      const json = await res.json()

      expect(json).toMatchObject({ payment_url: paymentUrl, amount: 17999, plan_type: 'plus' })
      expect(createPayreconPayment).toHaveBeenCalledWith({
        orderId: json.order_id,
        amount: 17999,
        description: 'Langganan DUONEAR Plus (30 hari)',
        expiresAt: json.expires_at,
        customer: { name: 'Tika', email: 'tika@example.com', mobile: '081234567890' },
      })
      expect(createMayarInvoice).not.toHaveBeenCalled()
      expect(callsFor(admin, 'payments', 'insert')[0].payload).toMatchObject({ provider: 'payrecon' })
      expect(callsFor(admin, 'payments', 'update')[0].payload).toEqual({ payment_url: paymentUrl })
    })

    it('keeps the order open when the invoice is not confirmed yet', async () => {
      vi.mocked(createPayreconPayment).mockResolvedValue({ kind: 'preparing' })
      const admin = setup()
      const res = await POST(request(order))

      expect(res.status).toBe(200)
      expect((await res.json()).payment_url).toBeNull()
      expect(callsFor(admin, 'payments', 'update')).toHaveLength(0)
    })

    it('continues an open order without a link instead of creating another one', async () => {
      const existing = {
        id: 'pay-old', order_id: 'DNR-OLD', payment_url: null, amount: 15000, plan_type: 'plus',
        expires_at: '2030-01-01T00:00:00+00:00',
      }
      const admin = setup({ 'payments.select': { data: existing } })
      const res = await POST(request(order))

      expect(await res.json()).toMatchObject({ order_id: 'DNR-OLD', payment_url: paymentUrl, amount: 15000 })
      expect(createPayreconPayment).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: 'DNR-OLD', amount: 15000, expiresAt: '2030-01-01T00:00:00.000Z' }),
      )
      expect(callsFor(admin, 'payments', 'insert')).toHaveLength(0)
    })

    it('marks only a pending order as failed when PayRecon refuses it', async () => {
      vi.mocked(createPayreconPayment).mockResolvedValue({ kind: 'failed' })
      const admin = setup()
      const res = await POST(request(order))

      expect(res.status).toBe(502)
      const update = callsFor(admin, 'payments', 'update')[0]
      expect(update.payload).toEqual({ status: 'failed' })
      expect(update.filters).toContainEqual(['eq', 'status', 'pending'])
    })

    it('creates no order when a setting is missing', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.stubEnv('PAYRECON_SIGNING_SECRET', '')
      const admin = setup()
      const res = await POST(request(order))

      expect(res.status).toBe(502)
      expect(callsFor(admin, 'payments', 'insert')).toHaveLength(0)
      expect(createPayreconPayment).not.toHaveBeenCalled()
    })
  })
})
