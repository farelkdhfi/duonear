import 'server-only'

const BASE_URL = process.env.MAYAR_BASE_URL ?? 'https://api.mayar.id'

interface Envelope<T> {
  statusCode: number
  messages: string
  data: T
}

async function mayarFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const key = process.env.MAYAR_API_KEY
  if (!key) throw new Error('MAYAR_API_KEY belum diset')

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  })

  const json = (await res.json().catch(() => null)) as Envelope<T> | null

  if (!res.ok || !json || json.statusCode !== 200) {
    throw new Error(`Mayar ${res.status}: ${json?.messages ?? 'unknown error'}`)
  }

  return json.data
}

export interface MayarInvoice {
  id: string
  transactionId: string
  link: string
  expiredAt: number
}

export function createMayarInvoice(input: {
  name: string
  email: string
  mobile: string
  description: string
  expiredAt: string // ISO 8601 UTC
  itemDescription: string
  amount: number
  orderId: string
  plan: string
}) {
  return mayarFetch<MayarInvoice>('/hl/v2/invoices/create', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      mobile: input.mobile,
      description: input.description,
      expiredAt: input.expiredAt,
      items: [{ quantity: 1, rate: input.amount, description: input.itemDescription }],
      // memakai key yang ada di contoh dokumentasi Mayar
      extraData: { noCustomer: input.orderId, idProd: input.plan },
    }),
  })
}

export interface MayarInvoiceDetail {
  id: string
  amount: number
  status: string // paid | unpaid | closed
}

export function getMayarInvoice(invoiceId: string) {
  return mayarFetch<MayarInvoiceDetail>(`/hl/v2/invoices/${encodeURIComponent(invoiceId)}`)
}