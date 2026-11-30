import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { settlePayment } from '@/lib/payments/settle'

export const dynamic = 'force-dynamic'

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get('token') ?? ''
  const expected = process.env.MAYAR_WEBHOOK_TOKEN ?? ''

  if (!expected || !safeEqual(token, expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Bad request' }, { status: 400 })

  if (body.event !== 'payment.received') {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const d = body.data ?? {}
  // id di webhook bisa berbeda dari id saat create invoice, jadi cocokkan ke beberapa kolom
  const keys = [d.transactionId, d.id, d.extraData?.noCustomer].filter(
    (v): v is string => typeof v === 'string' && v.length > 0,
  )

  if (keys.length === 0) return NextResponse.json({ ok: true, ignored: true })

  try {
    const admin = createAdminClient()
    let paymentId: string | null = null

    for (const column of ['mayar_transaction_id', 'mayar_invoice_id', 'order_id'] as const) {
      const { data } = await admin
        .from('payments')
        .select('id')
        .in(column, keys)
        .eq('status', 'pending')
        .limit(1)
        .maybeSingle()

      if (data) {
        paymentId = data.id
        break
      }
    }

    if (paymentId) await settlePayment(paymentId)

    // tidak ketemu: balas 200 supaya Mayar tidak retry terus-menerus
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[webhooks/mayar] error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 }) // Mayar akan retry
  }
}