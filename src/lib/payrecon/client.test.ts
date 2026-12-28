// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPayreconPayment } from './client'

const fetchMock = vi.fn()
const order = {
  orderId: 'DNR-1',
  amount: 17999,
  description: 'Langganan DUONEAR Plus (30 hari)',
  expiresAt: '2030-01-01T00:00:00.000Z',
  customer: { name: 'Tika', email: 'tika@example.com', mobile: '081234567890' },
}
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
const link = 'https://mayar.id/pay/abc'

describe('createPayreconPayment', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('PAYRECON_URL', 'https://payrecon.test/')
    vi.stubEnv('PAYRECON_API_KEY', 'key')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('sends the order with its ID as idempotency key', async () => {
    fetchMock.mockResolvedValue(reply(201, { status: 'pending', payment_url: link }))

    expect(await createPayreconPayment(order)).toEqual({ kind: 'ready', paymentUrl: link })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://payrecon.test/v1/payments')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer key', 'Idempotency-Key': 'DNR-1' })
    expect(JSON.parse(init.body)).toEqual({
      reference: 'DNR-1',
      amount_idr: 17999,
      description: order.description,
      customer: order.customer,
      expires_at: order.expiresAt,
    })
  })

  it.each([
    ['creating', 'preparing'],
    ['invoice_unknown', 'preparing'],
    ['needs_review', 'preparing'],
    ['paid', 'preparing'],
    ['failed', 'failed'],
    ['expired', 'failed'],
  ])('maps status %s to %s', async (status, kind) => {
    fetchMock.mockResolvedValue(reply(201, { status, payment_url: null }))
    expect(await createPayreconPayment(order)).toEqual({ kind })
  })

  it('repeats the same request after a timeout', async () => {
    fetchMock
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockResolvedValueOnce(reply(201, { status: 'pending', payment_url: link }))

    expect(await createPayreconPayment(order)).toEqual({ kind: 'ready', paymentUrl: link })
    const [first, second] = fetchMock.mock.calls.map(([, init]) => ({ body: init.body, headers: init.headers }))
    expect(second).toEqual(first)
  })

  it.each([500, 503, 429])('leaves the order open when the answer stays %i', async (status) => {
    fetchMock.mockImplementation(async () => reply(status, {}))
    expect(await createPayreconPayment(order)).toEqual({ kind: 'preparing' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it.each(['idempotency_key_reused', 'reference_exists'])('treats %s as an order that is already registered', async (code) => {
    fetchMock.mockResolvedValue(reply(409, { error: { code } }))
    expect(await createPayreconPayment(order)).toEqual({ kind: 'preparing' })
  })

  it.each([401, 422])('fails without a retry on %i', async (status) => {
    fetchMock.mockResolvedValue(reply(status, { error: { code: 'x' } }))
    expect(await createPayreconPayment(order)).toEqual({ kind: 'failed' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
