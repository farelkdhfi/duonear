import { createServer, type Server } from 'node:http'
import type { SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { adminClient, cleanupCouple, createTestCouple, type TestCouple } from '../helpers/integration'

/**
 * Runs DUONEAR's own routes against a real PayRecon process and a real
 * database. Only Mayar is fake. scripts/start-payrecon.sh prepares it.
 */

const session = vi.hoisted(() => ({ client: null as unknown }))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => session.client }))

import { POST as createOrder } from '@/app/api/payments/create/route'
import { GET as getStatus } from '@/app/api/payments/[orderId]/status/route'
import { POST as receiveEvent } from '@/app/api/webhooks/payrecon/route'

const FAKE_MAYAR = 'http://127.0.0.1:9090'
const CALLBACK_PORT = 3999 // Has to match scripts/start-payrecon.sh.
const url = process.env.PAYRECON_TEST_URL

if (!url && process.env.PAYRECON_TEST_REQUIRED) throw new Error('PayRecon has to run for this test')

/** Lets PayRecon reach the webhook route without starting Next.js. */
function serveEvents(received: number[]): Promise<Server> {
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const answer = await receiveEvent(new Request(`http://127.0.0.1:${CALLBACK_PORT}${req.url}`, {
      method: 'POST',
      headers: {
        'x-payrecon-timestamp': String(req.headers['x-payrecon-timestamp']),
        'x-payrecon-signature': String(req.headers['x-payrecon-signature']),
      },
      body: Buffer.concat(chunks).toString('utf8'),
    }))
    received.push(answer.status)
    res.writeHead(answer.status).end()
  })
  return new Promise((resolve) => server.listen(CALLBACK_PORT, '127.0.0.1', () => resolve(server)))
}

describe.skipIf(!url)('payments through PayRecon', () => {
  let admin: SupabaseClient
  let couple: TestCouple
  let server: Server
  const received: number[] = []

  const checkout = async () => {
    const res = await createOrder(new Request('http://localhost/api/payments/create', {
      method: 'POST',
      body: JSON.stringify({ plan: 'plus', phone: '081234567890' }),
    }))
    expect(res.status).toBe(200)
    return res.json()
  }
  const statusOf = async (orderId: string) =>
    (await getStatus(new Request('http://localhost'), { params: Promise.resolve({ orderId }) })).json()
  const pay = (paymentUrl: string) =>
    fetch(`${FAKE_MAYAR}/fake/invoices/${paymentUrl.split('/').pop()}/pay`, { method: 'POST' })
  const subscription = async () => (await couple.a.client.rpc('get_my_subscription')).data[0]

  beforeAll(async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.SUPABASE_TEST_URL!)
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_TEST_SERVICE_ROLE_KEY!)
    vi.stubEnv('PAYMENT_BACKEND', 'payrecon')
    vi.stubEnv('PAYRECON_URL', url!)
    vi.stubEnv('PAYRECON_API_KEY', process.env.PAYRECON_TEST_API_KEY!)
    vi.stubEnv('PAYRECON_SIGNING_SECRET', process.env.PAYRECON_TEST_SIGNING_SECRET!)
    admin = adminClient()
    couple = await createTestCouple(admin)
    session.client = couple.a.client
    server = await serveEvents(received)
  })

  afterAll(async () => {
    server?.close()
    await admin?.from('payments').delete().eq('relationship_id', couple?.relationshipId)
    await cleanupCouple(admin, couple)
    vi.unstubAllEnvs()
  })

  it('activates the plan once, from checkout to signed event', async () => {
    const order = await checkout()
    expect(order.payment_url).toContain('/invoices/')
    expect((await statusOf(order.order_id)).status).toBe('pending')
    expect((await subscription()).plan_type).toBe('free')

    // Clicking again continues the same order.
    expect((await checkout()).order_id).toBe(order.order_id)

    expect((await pay(order.payment_url)).ok).toBe(true)
    await expect.poll(async () => (await statusOf(order.order_id)).status, { timeout: 20_000, interval: 500 }).toBe('paid')

    const active = await subscription()
    expect(active).toMatchObject({ plan_type: 'plus', status: 'active' })

    // Mayar repeats its webhook. The paid period must not grow.
    expect((await pay(order.payment_url)).ok).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 5_000))
    expect((await subscription()).current_period_end).toBe(active.current_period_end)
    expect(received).toEqual([204])
  }, 60_000)

  it('starts a new order after the first one is paid', async () => {
    const order = await checkout()
    expect(order.payment_url).toContain('/invoices/')
    const { data } = await admin.from('payments').select('status, provider').eq('relationship_id', couple.relationshipId)
    expect(data).toHaveLength(2)
    expect(data).toEqual(expect.arrayContaining([
      { status: 'paid', provider: 'payrecon' },
      { status: 'pending', provider: 'payrecon' },
    ]))
  })
})
