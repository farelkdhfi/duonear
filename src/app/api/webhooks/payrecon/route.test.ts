// @vitest-environment node
import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { callsFor, createFakeSupabase, type FakeSupabaseConfig } from '@/tests/helpers/fake-supabase'

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))

import { createAdminClient } from '@/lib/supabase/admin'
import { config } from '@/proxy'
import { POST } from './route'

const SECRET = 'signing-secret'

function send(body: unknown, secret = SECRET) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const signature = `v1=${createHmac('sha256', secret).update(`${timestamp}.${text}`).digest('hex')}`
  return POST(new Request('http://localhost/api/webhooks/payrecon', {
    method: 'POST',
    headers: { 'X-PayRecon-Timestamp': timestamp, 'X-PayRecon-Signature': signature },
    body: text,
  }))
}

const event = (type: string, data: object = {}) => ({
  id: 'event-1',
  type,
  data: { reference: 'DNR-1', paid_amount_idr: null, payment_url: null, ...data },
})

function setup(override: FakeSupabaseConfig = {}) {
  const admin = createFakeSupabase({ 'payments.select': { data: { id: 'pay-1', amount: 17999 } }, ...override })
  vi.mocked(createAdminClient).mockReturnValue(admin as never)
  return admin
}

describe('POST /api/webhooks/payrecon', () => {
  beforeEach(() => {
    vi.stubEnv('PAYRECON_SIGNING_SECRET', SECRET)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => vi.unstubAllEnvs())

  it('is reachable without a session', () => {
    expect(new RegExp(`^${config.matcher[0]}$`).test('/api/webhooks/payrecon')).toBe(false)
  })

  it('refuses a wrong signature before touching the database', async () => {
    const admin = setup()
    expect((await send(event('payment.paid'), 'wrong')).status).toBe(401)
    expect(admin.calls).toHaveLength(0)
  })

  it('refuses every request when no secret is configured', async () => {
    vi.stubEnv('PAYRECON_SIGNING_SECRET', '')
    setup()
    expect((await send(event('payment.paid'), '')).status).toBe(401)
  })

  it.each(['not json', '{}', 'null', '{"type":"payment.paid"}'])('answers 400 to %s', async (body) => {
    setup()
    expect((await send(body)).status).toBe(400)
  })

  it('looks only at orders that were created through PayRecon', async () => {
    const admin = setup({ 'payments.select': { data: null } })
    expect((await send(event('payment.paid', { paid_amount_idr: 17999 }))).status).toBe(404)
    expect(callsFor(admin, 'payments', 'select')[0].filters).toContainEqual(['eq', 'provider', 'payrecon'])
    expect(admin.rpcCalls).toHaveLength(0)
  })

  it('activates the plan when the order is paid', async () => {
    const admin = setup()
    expect((await send(event('payment.paid', { paid_amount_idr: 17999 }))).status).toBe(204)
    expect(admin.rpcCalls).toEqual([{ name: 'activate_paid_plan', args: { p_payment_id: 'pay-1' } }])
  })

  it.each([null, 17998])('does not activate for an amount of %s', async (paid_amount_idr) => {
    const admin = setup()
    expect((await send(event('payment.paid', { paid_amount_idr }))).status).toBe(422)
    expect(admin.rpcCalls).toHaveLength(0)
  })

  it('answers 500 when activation fails, so PayRecon sends the event again', async () => {
    setup({ 'rpc.activate_paid_plan': { error: { message: 'RELATIONSHIP_GONE' } } })
    expect((await send(event('payment.paid', { paid_amount_idr: 17999 }))).status).toBe(500)
  })

  it.each([
    ['payment.pending', { payment_url: 'https://mayar.id/pay/abc' }, { payment_url: 'https://mayar.id/pay/abc' }],
    ['payment.expired', {}, { status: 'expired' }],
    ['payment.failed', {}, { status: 'failed' }],
  ])('applies %s only to a pending order', async (type, data, expected) => {
    const admin = setup()
    expect((await send(event(type, data))).status).toBe(204)
    const [update] = callsFor(admin, 'payments', 'update')
    expect(update.payload).toEqual(expected)
    expect(update.filters).toContainEqual(['eq', 'status', 'pending'])
  })

  it.each(['payment.needs_review', 'payment.something_new'])('accepts %s without a change', async (type) => {
    const admin = setup()
    expect((await send(event(type))).status).toBe(204)
    expect(callsFor(admin, 'payments', 'update')).toHaveLength(0)
  })

  it.each([
    ['reading', { 'payments.select': { error: { message: 'down' } } }],
    ['writing', { 'payments.update': { error: { message: 'down' } } }],
  ])('answers 500 when %s the order fails', async (_, override) => {
    setup(override)
    expect((await send(event('payment.expired'))).status).toBe(500)
  })
})
