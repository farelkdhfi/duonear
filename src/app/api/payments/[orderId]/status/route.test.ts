// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase } from '@/tests/helpers/fake-supabase'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/payments/settle', () => ({ settlePayment: vi.fn() }))

import { createClient } from '@/lib/supabase/server'
import { settlePayment } from '@/lib/payments/settle'
import { GET } from './route'

const row = (status: string) => ({
  id: 'pay-1',
  order_id: 'DNR-1',
  status,
  plan_type: 'plus',
  paid_at: null,
  payment_url: 'https://mayar.id/pay/abc',
  expires_at: '2030-01-01T00:00:00.000Z',
})

function call(orderId = 'DNR-1') {
  return GET(new Request(`http://localhost/api/payments/${orderId}/status`), {
    params: Promise.resolve({ orderId }),
  })
}

function setup(data: unknown) {
  vi.mocked(createClient).mockResolvedValue(
    createFakeSupabase({ 'payments.select': { data } }, { id: 'user-1' }) as never,
  )
}

describe('GET /api/payments/[orderId]/status', () => {
  beforeEach(() => {
    vi.mocked(settlePayment).mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('404 kalau pembayaran tidak ditemukan atau bukan milik user (diblok RLS)', async () => {
    setup(null)
    expect((await call()).status).toBe(404)
    expect(settlePayment).not.toHaveBeenCalled()
  })

  it('pending: memeriksa ke Mayar dan mengembalikan status terbaru', async () => {
    setup(row('pending'))
    vi.mocked(settlePayment).mockResolvedValue('paid')

    const res = await call()

    expect(settlePayment).toHaveBeenCalledWith('pay-1')
    expect((await res.json()).status).toBe('paid')
  })

  it.each(['paid', 'expired', 'failed'])('status %s langsung dikembalikan tanpa cek Mayar', async (status) => {
    setup(row(status))

    const res = await call()

    expect(settlePayment).not.toHaveBeenCalled()
    expect((await res.json()).status).toBe(status)
  })

  it('tetap 200 dengan status pending kalau pengecekan ke Mayar error', async () => {
    setup(row('pending'))
    vi.mocked(settlePayment).mockRejectedValue(new Error('Mayar down'))

    const res = await call()

    expect(res.status).toBe(200)
    expect((await res.json()).status).toBe('pending')
  })

  it('returns a pending PayRecon order without asking Mayar', async () => {
    setup({ ...row('pending'), payment_url: null, provider: 'payrecon' })

    const json = await (await call()).json()

    expect(settlePayment).not.toHaveBeenCalled()
    expect(json).toMatchObject({ status: 'pending', payment_url: null })
    expect(json).not.toHaveProperty('provider')
  })
})
