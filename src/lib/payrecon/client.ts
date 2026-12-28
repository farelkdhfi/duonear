import 'server-only'

// PayRecon allows itself 20 seconds for Mayar, so this has to be longer.
const TIMEOUT_MS = 25_000
const ATTEMPTS = 2

export interface PayreconOrder {
  orderId: string
  amount: number
  description: string
  expiresAt: string
  customer: { name: string; email: string; mobile: string }
}

/**
 * - ready: the invoice exists and can be paid
 * - preparing: PayRecon has not confirmed the invoice yet, so it may exist
 * - failed: there is certainly no invoice to pay
 */
export type PayreconResult = { kind: 'ready'; paymentUrl: string } | { kind: 'preparing' } | { kind: 'failed' }

/** New orders go through PayRecon only when this is set. Existing orders keep their provider. */
export const isPayreconEnabled = () => process.env.PAYMENT_BACKEND === 'payrecon'

function config() {
  const url = process.env.PAYRECON_URL
  const apiKey = process.env.PAYRECON_API_KEY
  return url && apiKey ? { url: url.replace(/\/+$/, ''), apiKey } : null
}

export const isPayreconConfigured = () => config() !== null && !!process.env.PAYRECON_SIGNING_SECRET

/**
 * Registers an order. The order ID is the idempotency key, so calling this
 * again for the same order never creates a second invoice.
 */
export async function createPayreconPayment(order: PayreconOrder): Promise<PayreconResult> {
  const settings = config()
  if (!settings) throw new Error('PAYRECON_URL and PAYRECON_API_KEY are required')

  const request = {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      'Idempotency-Key': order.orderId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      reference: order.orderId,
      amount_idr: order.amount,
      description: order.description,
      customer: order.customer,
      expires_at: order.expiresAt,
    }),
    cache: 'no-store',
  } as const

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    let res: Response
    try {
      res = await fetch(`${settings.url}/v1/payments`, { ...request, signal: AbortSignal.timeout(TIMEOUT_MS) })
    } catch (error) {
      console.warn('[payrecon] no answer:', order.orderId, error instanceof Error ? error.name : 'unknown')
      continue
    }
    if (res.status >= 500 || res.status === 429) {
      console.warn('[payrecon] try again:', order.orderId, res.status)
      continue
    }

    const body = await res.json().catch(() => null)
    if (res.ok) return fromPayment(body)

    const code = body?.error?.code
    // The order is already registered, only with other details such as a corrected phone number.
    if (res.status === 409 && (code === 'idempotency_key_reused' || code === 'reference_exists')) return { kind: 'preparing' }
    console.error('[payrecon] order refused:', order.orderId, res.status, code)
    return { kind: 'failed' }
  }
  return { kind: 'preparing' }
}

function fromPayment(payment: { status?: string; payment_url?: string | null } | null): PayreconResult {
  if (payment?.status === 'pending' && payment.payment_url) return { kind: 'ready', paymentUrl: payment.payment_url }
  if (payment?.status === 'failed' || payment?.status === 'expired') return { kind: 'failed' }
  return { kind: 'preparing' }
}
