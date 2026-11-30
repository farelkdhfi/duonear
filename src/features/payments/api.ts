import type { CreatePaymentResult, PaidPlan, PaymentStatusResult } from './types'

async function parse<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error ?? 'Terjadi kesalahan')
  return json as T
}

export async function createPayment(input: { plan: PaidPlan; phone: string }) {
  const res = await fetch('/api/payments/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return parse<CreatePaymentResult>(res)
}

export async function getPaymentStatus(orderId: string) {
  const res = await fetch(`/api/payments/${encodeURIComponent(orderId)}/status`, { cache: 'no-store' })
  return parse<PaymentStatusResult>(res)
}