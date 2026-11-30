'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, ExternalLink, Loader2 } from 'lucide-react'
import { subscriptionKeys } from '@/features/subscription/queries'
import { useCreatePayment, usePaymentStatus } from '../queries'
import type { PaidPlan } from '../types'

// hanya untuk tampilan; harga yang ditagih selalu dari server
const PLAN_INFO: Record<PaidPlan, { name: string; price: number }> = {
  plus: { name: 'DUONEAR Plus', price: 17999 },
  pro: { name: 'DUONEAR Pro', price: 25999 },
}

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`

interface Props {
  plan: PaidPlan
  onBack: () => void
  onClose: () => void
}

export default function CheckoutPanel({ plan, onBack, onClose }: Props) {
  const qc = useQueryClient()
  const info = PLAN_INFO[plan]

  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null)

  const create = useCreatePayment()
  const { data: status } = usePaymentStatus(orderId)

  useEffect(() => {
    if (status?.status !== 'paid') return
    qc.invalidateQueries({ queryKey: subscriptionKeys.mine() })
    const t = window.setTimeout(onClose, 2200)
    return () => window.clearTimeout(t)
  }, [status?.status, qc, onClose])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!/^(\+?62|0)8\d{8,12}$/.test(phone.replace(/[\s-]/g, ''))) {
      setPhoneError('Masukkan nomor HP yang valid, contoh 081234567890')
      return
    }
    setPhoneError(null)

    create.mutate(
      { plan, phone },
      {
        onSuccess: (result) => {
          setOrderId(result.order_id)
          setPaymentUrl(result.payment_url)
          window.open(result.payment_url, '_blank', 'noopener,noreferrer')
        },
      },
    )
  }

  /* ---------- sukses ---------- */
  if (status?.status === 'paid') {
    return (
      <div className="py-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Check size={26} />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Pembayaran berhasil 🎉</h3>
        <p className="mt-1 text-sm text-neutral-500">{info.name} sudah aktif untuk kalian berdua.</p>
      </div>
    )
  }

  /* ---------- kedaluwarsa / gagal ---------- */
  if (status?.status === 'expired' || status?.status === 'failed') {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-neutral-700">
          {status.status === 'expired' ? 'Pembayaran kedaluwarsa.' : 'Pembayaran gagal.'}
        </p>
        <button
          type="button"
          onClick={() => { setOrderId(null); setPaymentUrl(null) }}
          className="mt-4 h-11 rounded-full bg-neutral-900 px-6 text-sm font-semibold text-white"
        >
          Coba lagi
        </button>
      </div>
    )
  }

  /* ---------- menunggu pembayaran ---------- */
  if (orderId) {
    return (
      <div className="py-8 text-center">
        <Loader2 className="mx-auto animate-spin text-neutral-300" />
        <h3 className="mt-4 text-base font-semibold">Menunggu pembayaran...</h3>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-neutral-500">
          Selesaikan pembayaran di tab yang terbuka. Halaman ini akan otomatis berubah begitu pembayaran terdeteksi.
        </p>

        {paymentUrl && (
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-6 text-sm font-semibold text-white"
          >
            Buka halaman pembayaran
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    )
  }

  /* ---------- form ---------- */
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-700"
      >
        <ArrowLeft size={14} />
        Ganti paket
      </button>

      <div className="rounded-2xl border border-black/[0.06] bg-neutral-50 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Kamu memilih</p>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-base font-semibold">{info.name}</span>
          <span className="text-base font-semibold">{rupiah(info.price)}<span className="text-xs font-normal text-neutral-400"> / 30 hari</span></span>
        </div>
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs font-medium text-neutral-600">
          Nomor HP
        </label>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="081234567890"
          autoComplete="tel"
          className="mt-2 h-12 w-full rounded-2xl border border-black/[0.08] bg-white px-4 text-sm outline-none focus:border-neutral-400"
        />
        <p className="mt-1.5 text-[11px] text-neutral-400">
          Diperlukan oleh penyedia pembayaran untuk bukti transaksi. Tidak disimpan di DUONEAR.
        </p>
        {phoneError && <p className="mt-1.5 text-xs font-medium text-rose-500">{phoneError}</p>}
      </div>

      {create.isError && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-500">
          {create.error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={create.isPending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
      >
        {create.isPending ? <Loader2 size={15} className="animate-spin" /> : `Bayar ${rupiah(info.price)}`}
      </button>

      <p className="text-center text-[10px] text-neutral-400">
        QRIS, virtual account, dan e-wallet · diproses oleh Mayar
      </p>
    </form>
  )
}