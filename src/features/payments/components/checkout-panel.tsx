'use client'

import { useTranslations, useLocale } from "next-intl";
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

interface Props {
  plan: PaidPlan
  onBack: () => void
  onClose: () => void
}

export default function CheckoutPanel({ plan, onBack, onClose }: Props) {
  const featureText = useTranslations("featureUi");
  const uiLocale = useLocale();

  const rupiah = (n: number) => `Rp ${n.toLocaleString(uiLocale)}`
  const paymentErrors: Record<string, string> = {
    "Paket tidak valid": featureText("paymentError0"),
    "Nomor HP tidak valid": featureText("paymentError1"),
    "Kamu belum punya relationship": featureText("paymentError2"),
    "Paket tidak ditemukan": featureText("paymentError3"),
    "Paket Pro kamu masih aktif.": featureText("paymentError4"),
    "Gagal membuat pesanan": featureText("paymentError5"),
    "Gagal membuat pembayaran. Coba lagi sebentar lagi.": featureText("paymentError6"),
    "Unauthorized": featureText("paymentError7"),
    "Terjadi kesalahan": featureText("paymentError8"),
  };
  const qc = useQueryClient()
  const info = PLAN_INFO[plan]

  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState(false)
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
      setPhoneError(true)
      return
    }
    setPhoneError(false)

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
        <h3 className="mt-4 text-lg font-semibold">{featureText("paymentSuccessful")}</h3>
        <p className="mt-1 text-sm text-neutral-500">{info.name}{" "}{featureText("isNowActiveForBothOfYou")}</p>
      </div>
    )
  }

  /* ---------- kedaluwarsa / gagal ---------- */
  if (status?.status === 'expired' || status?.status === 'failed') {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-neutral-700">
          {status.status === 'expired' ? featureText("paymentExpired") : featureText("paymentFailed")}
        </p>
        <button
          type="button"
          onClick={() => { setOrderId(null); setPaymentUrl(null) }}
          className="mt-4 h-11 rounded-full bg-neutral-900 px-6 text-sm font-semibold text-white"
        >{featureText("tryAgain")}</button>
      </div>
    )
  }

  /* ---------- menunggu pembayaran ---------- */
  if (orderId) {
    return (
      <div className="py-8 text-center">
        <Loader2 className="mx-auto animate-spin text-neutral-300" />
        <h3 className="mt-4 text-base font-semibold">{featureText("waitingForPayment")}</h3>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-neutral-500">{featureText("completeYourPaymentInTheOpenedTabThisPageWillUpdateAutomaticallyOncePaymentIsDetected")}</p>

        {paymentUrl && (
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-6 text-sm font-semibold text-white"
          >{featureText("openPaymentPage")}<ExternalLink size={14} />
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
        <ArrowLeft size={14} />{featureText("changePlan")}</button>

      <div className="rounded-2xl border border-black/[0.06] bg-neutral-50 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">{featureText("youSelected")}</p>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-base font-semibold">{info.name}</span>
          <span className="text-base font-semibold">{rupiah(info.price)}<span className="text-xs font-normal text-neutral-400">{" "}{featureText("30Days")}</span></span>
        </div>
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs font-medium text-neutral-600">{featureText("phoneNumber")}</label>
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
        <p className="mt-1.5 text-[11px] text-neutral-400">{featureText("requiredByThePaymentProviderForYourReceiptNotStoredInDuonear")}</p>
        {phoneError && <p className="mt-1.5 text-xs font-medium text-rose-500">{featureText("enterAValidPhoneNumberEG081234567890")}</p>}
      </div>

      {create.isError && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-500">
          {Object.hasOwn(paymentErrors, create.error.message) ? paymentErrors[create.error.message] : featureText("paymentErrorUnknown")}
        </p>
      )}

      <button
        type="submit"
        disabled={create.isPending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
      >
        {create.isPending ? <Loader2 size={15} className="animate-spin" /> : featureText("payAmount", { price: rupiah(info.price) })}
      </button>

      <p className="text-center text-[10px] text-neutral-400">{featureText("qrisVirtualAccountsAndEWalletsProcessedByMayar")}</p>
    </form>
  )
}