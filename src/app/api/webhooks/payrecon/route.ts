import { createAdminClient } from '@/lib/supabase/admin'
import { isValidSignature } from '@/lib/payrecon/signature'

// This route has to stay under /api/webhooks. The proxy sends other API requests without a session to /login.
export const dynamic = 'force-dynamic'

interface PayreconEvent {
  type: string
  data: {
    reference: string
    paid_amount_idr: number | null
    payment_url: string | null
  }
}

const answer = (status: number) => new Response(null, { status })

/**
 * PayRecon sends an event again until it gets a 2xx answer, so the same event
 * can arrive twice. Every change below has the same result when it is repeated.
 */
export async function POST(req: Request) {
  const body = await req.text() // The signature covers the exact bytes.
  const isValid = isValidSignature({
    secret: process.env.PAYRECON_SIGNING_SECRET ?? '',
    timestamp: req.headers.get('x-payrecon-timestamp') ?? '',
    signature: req.headers.get('x-payrecon-signature') ?? '',
    body,
  })
  if (!isValid) return answer(401)

  const event = parse(body)
  if (!event) return answer(400)
  const { type, data } = event

  const admin = createAdminClient()
  const { data: payment, error } = await admin
    .from('payments')
    .select('id, amount')
    .eq('order_id', data.reference)
    .eq('provider', 'payrecon')
    .maybeSingle()
  if (error) return answer(500)
  if (!payment) return answer(404)

  if (type === 'payment.paid') {
    if (!data.paid_amount_idr || data.paid_amount_idr < payment.amount) {
      console.error('[webhooks/payrecon] amount too low:', data.reference)
      return answer(422)
    }
    // Locks the row and returns early when the order is already paid.
    const { error } = await admin.rpc('activate_paid_plan', { p_payment_id: payment.id })
    if (error) {
      console.error('[webhooks/payrecon] activation failed:', data.reference, error.message)
      return answer(500)
    }
    return answer(204)
  }

  const change = changeFor(event)
  if (!change) {
    if (type === 'payment.needs_review') console.warn('[webhooks/payrecon] needs review:', data.reference)
    return answer(204)
  }
  // The status filter keeps an event that arrives late from undoing a paid order.
  const { error: updateError } = await admin.from('payments').update(change).eq('id', payment.id).eq('status', 'pending')
  return answer(updateError ? 500 : 204)
}

function changeFor({ type, data }: PayreconEvent) {
  if (type === 'payment.pending' && data.payment_url) return { payment_url: data.payment_url }
  if (type === 'payment.expired') return { status: 'expired' }
  if (type === 'payment.failed') return { status: 'failed' }
  return null
}

function parse(body: string): PayreconEvent | null {
  try {
    const event = JSON.parse(body)
    return typeof event?.type === 'string' && typeof event.data?.reference === 'string' ? event : null
  } catch {
    return null
  }
}
