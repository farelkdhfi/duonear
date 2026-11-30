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
  const { data: payment } = await supabase
    .from('payments')
    .select('id, order_id, status, plan_type, paid_at, payment_url, expires_at')
    .eq('order_id', orderId)
    .maybeSingle()

  if (!payment) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let status = payment.status as string

  if (status === 'pending') {
    try {
      status = await settlePayment(payment.id)
    } catch (error) {
      console.error('[payments/status] settle error:', error)
    }
  }

  return NextResponse.json({ ...payment, status })
}