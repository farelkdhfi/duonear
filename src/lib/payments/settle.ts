import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { getMayarInvoice } from '@/lib/mayar/client'

export type SettleResult = 'paid' | 'pending' | 'expired' | 'failed'

export async function settlePayment(paymentId: string): Promise<SettleResult> {
  const admin = createAdminClient()

  const { data: payment } = await admin
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .single()

  if (!payment) return 'failed'
  if (payment.status !== 'pending') return payment.status as SettleResult
  if (!payment.mayar_invoice_id) return 'pending'

  // sumber kebenaran: status invoice di Mayar, bukan isi webhook
  const invoice = await getMayarInvoice(payment.mayar_invoice_id)

  if (invoice.status === 'paid' && Number(invoice.amount) >= payment.amount) {
    const { error } = await admin.rpc('activate_paid_plan', { p_payment_id: payment.id })
    if (error) throw new Error(error.message)
    return 'paid'
  }

  const isPastExpiry = new Date(payment.expires_at).getTime() < Date.now()

  if (invoice.status === 'closed' || isPastExpiry) {
    await admin.from('payments').update({ status: 'expired' }).eq('id', payment.id)
    return 'expired'
  }

  return 'pending'
}