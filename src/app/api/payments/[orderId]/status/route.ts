import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { settlePayment } from '@/lib/payments/settle'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await params
  const supabase = await createClient()

  // RLS memastikan hanya pemilik / member relationship yang bisa membaca
  const { data } = await supabase
    .from('payments')
    .select('id, order_id, status, plan_type, paid_at, payment_url, expires_at, provider')
    .eq('order_id', orderId)
    .maybeSingle()

  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { provider, ...payment } = data
  let status = payment.status as string

  // PayRecon reports changes by itself through /api/webhooks/payrecon.
  if (status === 'pending' && provider !== 'payrecon') {
    try {
      status = await settlePayment(payment.id)
    } catch (error) {
      console.error('[payments/status] settle error:', error)
    }
  }

  return NextResponse.json({ ...payment, status })
}
