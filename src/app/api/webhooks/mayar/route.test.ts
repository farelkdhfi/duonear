// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createFakeSupabase,
  type FakeSupabaseConfig,
} from '@/tests/helpers/fake-supabase'

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))
vi.mock('@/lib/payments/settle', () => ({ settlePayment: vi.fn() }))

import { createAdminClient } from '@/lib/supabase/admin'
import { settlePayment } from '@/lib/payments/settle'
import { POST } from './route'

const TOKEN = 'rahasia-webhook-token-1234567890'

function request(body: unknown, token: string | null = TOKEN) {
  const url = new URL('http://localhost/api/webhooks/mayar')
  if (token !== null) url.searchParams.set('token', token)
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const paidEvent = {
  event: 'payment.received',
  data: { id: 'inv-1', transactionId: 'tx-1', status: 'SUCCESS' },
}

function setupAdmin(perTable: FakeSupabaseConfig = {}) {
  const admin = createFakeSupabase({ 'payments.select': { data: null }, ...perTable })
  vi.mocked(createAdminClient).mockReturnValue(admin as never)
  return admin
}

describe('POST /api/webhooks/mayar', () => {
  beforeEach(() => {
    process.env.MAYAR_WEBHOOK_TOKEN = TOKEN
    vi.mocked(settlePayment).mockReset()
    vi.mocked(settlePayment).mockResolvedValue('paid')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('autentikasi', () => {
    it('401 tanpa token', async () => {
      setupAdmin()
      expect((await POST(request(paidEvent, null))).status).toBe(401)
      expect(settlePayment).not.toHaveBeenCalled()
    })

    it('401 dengan token salah', async () => {
      setupAdmin()
      expect((await POST(request(paidEvent, 'salah'))).status).toBe(401)
      expect(settlePayment).not.toHaveBeenCalled()
    })

    it('401 dengan token berbeda panjang', async () => {
      setupAdmin()
      expect((await POST(request(paidEvent, TOKEN + 'x'))).status).toBe(401)
    })

    it('401 kalau MAYAR_WEBHOOK_TOKEN tidak diset di server (tidak boleh terbuka)', async () => {
      delete process.env.MAYAR_WEBHOOK_TOKEN
      setupAdmin()
      expect((await POST(request(paidEvent, ''))).status).toBe(401)
    })
  })

  describe('validasi payload', () => {
    it('400 untuk body bukan JSON', async () => {
      setupAdmin()
      expect((await POST(request('bukan json'))).status).toBe(400)
    })

    it('mengabaikan event selain payment.received', async () => {
      setupAdmin()
      const res = await POST(request({ event: 'membership.memberExpired', data: { id: 'x' } }))
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ ignored: true })
      expect(settlePayment).not.toHaveBeenCalled()
    })

    it('mengabaikan payload tanpa id apa pun', async () => {
      setupAdmin()
      const res = await POST(request({ event: 'payment.received', data: {} }))
      expect(res.status).toBe(200)
      expect(settlePayment).not.toHaveBeenCalled()
    })
  })

  describe('pencocokan pembayaran', () => {
    it('settle pembayaran yang cocok', async () => {
      setupAdmin({ 'payments.select': { data: { id: 'pay-1' } } })

      const res = await POST(request(paidEvent))

      expect(res.status).toBe(200)
      expect(settlePayment).toHaveBeenCalledWith('pay-1')
    })

    it('mencari berdasarkan transactionId, id, dan extraData.noCustomer', async () => {
      const admin = setupAdmin()

      await POST(
        request({
          event: 'payment.received',
          data: { id: 'inv-1', transactionId: 'tx-1', extraData: { noCustomer: 'DNR-1' } },
        }),
      )

      const inFilters = admin.calls
        .filter((c) => c.table === 'payments')
        .flatMap((c) => c.filters)
        .filter((f) => f[0] === 'in')

      expect(inFilters).toEqual([
        ['in', 'mayar_transaction_id', ['tx-1', 'inv-1', 'DNR-1']],
        ['in', 'mayar_invoice_id', ['tx-1', 'inv-1', 'DNR-1']],
        ['in', 'order_id', ['tx-1', 'inv-1', 'DNR-1']],
      ])
    })

    it('hanya mencocokkan pembayaran yang masih pending (retry webhook tidak memproses ulang)', async () => {
      const admin = setupAdmin()
      await POST(request(paidEvent))

      const eqStatus = admin.calls
        .filter((c) => c.table === 'payments')
        .flatMap((c) => c.filters)
        .filter((f) => f[0] === 'eq' && f[1] === 'status')

      expect(eqStatus.length).toBeGreaterThan(0)
      expect(eqStatus.every((f) => f[2] === 'pending')).toBe(true)
    })

    it('200 tanpa settle kalau tidak ada pembayaran yang cocok (cegah retry tak berujung)', async () => {
      setupAdmin({ 'payments.select': { data: null } })

      const res = await POST(request(paidEvent))

      expect(res.status).toBe(200)
      expect(settlePayment).not.toHaveBeenCalled()
    })

    it('mengabaikan nilai id non-string', async () => {
      const admin = setupAdmin()
      const res = await POST(
        request({ event: 'payment.received', data: { id: 123, transactionId: { a: 1 } } }),
      )
      expect(res.status).toBe(200)
      expect(admin.calls).toHaveLength(0)
    })
  })

  describe('error handling', () => {
    it('500 kalau settle gagal supaya Mayar mencoba lagi', async () => {
      setupAdmin({ 'payments.select': { data: { id: 'pay-1' } } })
      vi.mocked(settlePayment).mockRejectedValue(new Error('rpc gagal'))

      const res = await POST(request(paidEvent))

      expect(res.status).toBe(500)
    })
  })
})
