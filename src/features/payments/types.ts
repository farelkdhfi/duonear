export type PaidPlan = 'plus' | 'pro'
export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed'

export interface CreatePaymentResult {
  order_id: string
  /** Null while the invoice is still being prepared. */
  payment_url: string | null
  expires_at: string
  amount: number
  plan_type: PaidPlan
}

export interface PaymentStatusResult {
  order_id: string
  status: PaymentStatus
  plan_type: PaidPlan
  paid_at: string | null
  payment_url: string | null
  expires_at: string
}