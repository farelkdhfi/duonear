// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, callsFor } from '@/tests/helpers/fake-supabase'

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))
vi.mock('@/lib/mayar/client', () => ({ getMayarInvoice: vi.fn() }))

import { createAdminClient } from '@/lib/supabase/admin'
import { getMayarInvoice } from '@/lib/mayar/client'
import { settlePayment } from './settle'

const FUTURE = new Date(Date.now() + 60 * 60 * 1000).toISOString()
const PAST = new Date(Date.now() - 60 * 60 * 1000).toISOString()

function payment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pay-1',
    status: 'pending',
    amount: 17999,
    mayar_invoice_id: 'inv-1',
    expires_at: FUTURE,
    ...overrides,
  }
}

function setup(paymentRow: unknown, rpcResult: { error?: unknown } = {}) {
  const admin = createFakeSupabase({
    'payments.select': { data: paymentRow },
    'rpc.activate_paid_plan': { data: null, error: rpcResult.error ?? null },
  })
  vi.mocked(createAdminClient).mockReturnValue(admin as never)
  return admin
}

describe('settlePayment', () => {
  beforeEach(() => {
    vi.mocked(getMayarInvoice).mockReset()
  })

  it('failed kalau pembayaran tidak ditemukan', async () => {
    setup(null)
    expect(await settlePayment('x')).toBe('failed')
    expect(getMayarInvoice).not.toHaveBeenCalled()
  })

  it.each(['paid', 'expired', 'failed'] as const)(
    'tidak menyentuh Mayar kalau status sudah %s',
    async (status) => {
      const admin = setup(payment({ status }))
      expect(await settlePayment('pay-1')).toBe(status)
      expect(getMayarInvoice).not.toHaveBeenCalled()
      expect(admin.rpcCalls).toHaveLength(0)
    },
  )

  it('tetap pending kalau invoice belum dibuat di Mayar', async () => {
    setup(payment({ mayar_invoice_id: null }))
    expect(await settlePayment('pay-1')).toBe('pending')
    expect(getMayarInvoice).not.toHaveBeenCalled()
  })

  it('mengaktifkan langganan kalau invoice paid dan nominal sesuai', async () => {
    const admin = setup(payment())
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'paid' })

    expect(await settlePayment('pay-1')).toBe('paid')
    expect(getMayarInvoice).toHaveBeenCalledWith('inv-1')
    expect(admin.rpcCalls).toEqual([{ name: 'activate_paid_plan', args: { p_payment_id: 'pay-1' } }])
  })

  it('menerima nominal lebih besar dari tagihan', async () => {
    const admin = setup(payment())
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 20000, status: 'paid' })

    expect(await settlePayment('pay-1')).toBe('paid')
    expect(admin.rpcCalls).toHaveLength(1)
  })

  it('TIDAK mengaktifkan kalau nominal kurang dari tagihan', async () => {
    const admin = setup(payment())
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 1000, status: 'paid' })

    expect(await settlePayment('pay-1')).toBe('pending')
    expect(admin.rpcCalls).toHaveLength(0)
  })

  it('TIDAK mengaktifkan kalau invoice belum dibayar', async () => {
    const admin = setup(payment())
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'unpaid' })

    expect(await settlePayment('pay-1')).toBe('pending')
    expect(admin.rpcCalls).toHaveLength(0)
  })

  it('menandai expired kalau invoice closed', async () => {
    const admin = setup(payment())
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'closed' })

    expect(await settlePayment('pay-1')).toBe('expired')

    const updates = callsFor(admin, 'payments', 'update')
    expect(updates).toHaveLength(1)
    expect(updates[0].payload).toEqual({ status: 'expired' })
  })

  it('menandai expired kalau lewat batas waktu dan belum dibayar', async () => {
    const admin = setup(payment({ expires_at: PAST }))
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'unpaid' })

    expect(await settlePayment('pay-1')).toBe('expired')
    expect(callsFor(admin, 'payments', 'update')).toHaveLength(1)
  })

  it('pembayaran yang sudah lunas tetap diaktifkan walau melewati batas waktu', async () => {
    const admin = setup(payment({ expires_at: PAST }))
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'paid' })

    expect(await settlePayment('pay-1')).toBe('paid')
    expect(admin.rpcCalls).toHaveLength(1)
  })

  it('melempar error kalau RPC aktivasi gagal (supaya webhook di-retry)', async () => {
    setup(payment(), { error: { message: 'boom' } })
    vi.mocked(getMayarInvoice).mockResolvedValue({ id: 'inv-1', amount: 17999, status: 'paid' })

    await expect(settlePayment('pay-1')).rejects.toThrow('boom')
  })

  it('error dari Mayar diteruskan (tidak diam-diam dianggap pending)', async () => {
    setup(payment())
    vi.mocked(getMayarInvoice).mockRejectedValue(new Error('Mayar 500'))

    await expect(settlePayment('pay-1')).rejects.toThrow('Mayar 500')
  })
})
