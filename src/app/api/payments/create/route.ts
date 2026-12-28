import { NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createMayarInvoice } from '@/lib/mayar/client'
import { createPayreconPayment, isPayreconConfigured, isPayreconEnabled } from '@/lib/payrecon/client'
import { normalizePhone } from '@/lib/payments/phone'

export const dynamic = 'force-dynamic'
export const maxDuration = 60 // PayRecon is asked at most twice, for 25 seconds each.

const PLANS = { plus: 'DUONEAR Plus', pro: 'DUONEAR Pro' } as const
type Plan = keyof typeof PLANS

const CREATE_FAILED = 'Gagal membuat pembayaran. Coba lagi sebentar lagi.'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const plan = body?.plan as Plan
  const phone = normalizePhone(String(body?.phone ?? ''))

  if (!(plan in PLANS)) return NextResponse.json({ error: 'Paket tidak valid' }, { status: 400 })
  if (!phone) return NextResponse.json({ error: 'Nomor HP tidak valid' }, { status: 400 })

  const admin = createAdminClient()

  const { data: member } = await admin
    .from('relationship_members')
    .select('relationship_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!member) return NextResponse.json({ error: 'Kamu belum punya relationship' }, { status: 400 })

  // harga SELALU dari database
  const { data: planRow } = await admin
    .from('subscription_plans')
    .select('price_monthly')
    .eq('plan_type', plan)
    .single()

  if (!planRow) return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 400 })
  const amount = Math.round(Number(planRow.price_monthly))

  // jangan izinkan "turun" dari Pro yang masih aktif ke Plus
  if (plan === 'plus') {
    const { data: sub } = await admin
      .from('subscriptions')
      .select('status, current_period_end, plan_id')
      .eq('relationship_id', member.relationship_id)
      .maybeSingle()

    if (sub?.status === 'active' && sub.current_period_end && new Date(sub.current_period_end) > new Date()) {
      const { data: current } = await admin
        .from('subscription_plans').select('plan_type').eq('id', sub.plan_id).single()

      if (current?.plan_type === 'pro') {
        return NextResponse.json({ error: 'Paket Pro kamu masih aktif.' }, { status: 409 })
      }
    }
  }

  const usePayrecon = isPayreconEnabled()
  if (usePayrecon && !isPayreconConfigured()) {
    console.error('[payments/create] PayRecon is enabled but not configured')
    return NextResponse.json({ error: CREATE_FAILED }, { status: 502 })
  }

  // pakai ulang pembayaran pending milik user yang sama (hindari invoice dobel / 429 dari Mayar)
  const pending = admin
    .from('payments')
    .select('id, order_id, payment_url, expires_at, amount, plan_type')
    .eq('user_id', user.id)
    .eq('plan_type', plan)
    .eq('status', 'pending')
    .gt('expires_at', new Date().toISOString())
  // A PayRecon order without a link may still have an invoice, so it is continued and not replaced.
  const { data: existing } = await (usePayrecon
    ? pending.or('payment_url.not.is.null,provider.eq.payrecon')
    : pending.not('payment_url', 'is', null))
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existing?.payment_url) {
    return NextResponse.json({
      order_id: existing.order_id,
      payment_url: existing.payment_url,
      expires_at: existing.expires_at,
      amount: existing.amount,
      plan_type: existing.plan_type,
    })
  }

  const { data: profile } = await admin
    .from('profiles').select('display_name').eq('id', user.id).single()

  const customer = { name: profile?.display_name || 'Pengguna DUONEAR', email: user.email!, mobile: phone }

  async function payWithPayrecon(order: { id: string; order_id: string; amount: number; expires_at: string }) {
    const expiresAt = new Date(order.expires_at).toISOString()
    const result = await createPayreconPayment({
      orderId: order.order_id,
      amount: order.amount,
      description: `Langganan ${PLANS[plan]} (30 hari)`,
      expiresAt,
      customer,
    })
    // An event from PayRecon can settle the order before this update runs.
    const update = (values: object) => admin.from('payments').update(values).eq('id', order.id).eq('status', 'pending')

    if (result.kind === 'failed') {
      await update({ status: 'failed' })
      return NextResponse.json({ error: CREATE_FAILED }, { status: 502 })
    }
    const paymentUrl = result.kind === 'ready' ? result.paymentUrl : null
    if (paymentUrl) await update({ payment_url: paymentUrl })

    return NextResponse.json({
      order_id: order.order_id,
      payment_url: paymentUrl,
      expires_at: expiresAt,
      amount: order.amount,
      plan_type: plan,
    })
  }

  if (existing) return payWithPayrecon(existing)

  const orderId = `DNR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(4).toString('hex').toUpperCase()}`
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

  const { data: payment, error: insertError } = await admin
    .from('payments')
    .insert({
      order_id: orderId,
      relationship_id: member.relationship_id,
      user_id: user.id,
      plan_type: plan,
      duration_days: 30,
      amount,
      expires_at: expiresAt.toISOString(),
      ...(usePayrecon && { provider: 'payrecon' }),
    })
    .select()
    .single()

  if (insertError || !payment) {
    return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 })
  }

  if (usePayrecon) {
    return payWithPayrecon({ id: payment.id, order_id: orderId, amount, expires_at: expiresAt.toISOString() })
  }

  try {
    const invoice = await createMayarInvoice({
      ...customer,
      description: `Langganan ${PLANS[plan]} (30 hari)`,
      expiredAt: expiresAt.toISOString(),
      itemDescription: `${PLANS[plan]} - 30 hari`,
      amount,
      orderId,
      plan,
    })

    await admin
      .from('payments')
      .update({
        mayar_invoice_id: invoice.id,
        mayar_transaction_id: invoice.transactionId,
        payment_url: invoice.link,
      })
      .eq('id', payment.id)

    return NextResponse.json({
      order_id: orderId,
      payment_url: invoice.link,
      expires_at: expiresAt.toISOString(),
      amount,
      plan_type: plan,
    })
  } catch (error) {
    console.error('[payments/create] Mayar error:', error)
    await admin.from('payments').update({ status: 'failed' }).eq('id', payment.id)
    return NextResponse.json({ error: CREATE_FAILED }, { status: 502 })
  }
}
