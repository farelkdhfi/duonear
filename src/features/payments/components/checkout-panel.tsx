'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { ExternalLink } from 'lucide-react'
import { ObjectImage } from '@/components/objects/object-image'
import { Button, buttonClass } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { PRICES } from '@/features/subscription/plans'
import { subscriptionKeys } from '@/features/subscription/queries'
import { useRupiah } from '@/lib/use-rupiah'
import { useCreatePayment, usePaymentStatus } from '../queries'
import type { PaidPlan } from '../types'

const NAMES: Record<PaidPlan, string> = { plus: 'DUONEAR Plus', pro: 'DUONEAR Pro' }
const PHONE = /^(\+?62|0)8\d{8,12}$/
const CLOSE_AFTER_MS = 2200

/** The messages the payment route answers with. */
const errorKeys = {
  'Paket tidak valid': 'invalidPlan',
  'Nomor HP tidak valid': 'invalidPhone',
  'Kamu belum punya relationship': 'noRelationship',
  'Paket tidak ditemukan': 'planNotFound',
  'Paket Pro kamu masih aktif.': 'proActive',
  'Gagal membuat pesanan': 'orderFailed',
  'Gagal membuat pembayaran. Coba lagi sebentar lagi.': 'paymentFailed',
  Unauthorized: 'signedOut',
  'Terjadi kesalahan': 'unknown',
} as const

const getErrorKey = (message: string) => (Object.hasOwn(errorKeys, message) ? errorKeys[message as keyof typeof errorKeys] : 'unknown')

interface Props {
  plan: PaidPlan
  onBack: () => void
  onClose: () => void
}

export default function CheckoutPanel({ plan, onBack, onClose }: Props) {
  const t = useTranslations('payments')
  const { rupiah } = useRupiah()
  const queryClient = useQueryClient()
  const [phone, setPhone] = useState('')
  const [isPhoneWrong, setIsPhoneWrong] = useState(false)
  const [order, setOrder] = useState<{ id: string; url: string | null } | null>(null)
  const create = useCreatePayment()
  const { data: status } = usePaymentStatus(order?.id ?? null)
  const price = rupiah(PRICES[plan].now)

  const isPaid = status?.status === 'paid'
  useEffect(() => {
    if (!isPaid) return
    void queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine() })
    const timer = setTimeout(onClose, CLOSE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [isPaid, queryClient, onClose])

  function pay(event: React.FormEvent) {
    event.preventDefault()
    const isValid = PHONE.test(phone.replace(/[\s-]/g, ''))
    setIsPhoneWrong(!isValid)
    if (isValid) createOrder()
  }

  function createOrder() {
    create.mutate({ plan, phone }, {
      onSuccess: (result) => {
        setOrder({ id: result.order_id, url: result.payment_url })
        if (result.payment_url) window.open(result.payment_url, '_blank', 'noopener,noreferrer')
      },
    })
  }

  if (isPaid) {
    return (
      <div role="status" className="pb-3 text-center">
        <ObjectImage name="gift" className="mx-auto w-40" />
        <h3 className="mt-4 text-[24px] font-semibold tracking-[-0.03em]">{t('paid.title')}</h3>
        <p className="mt-1.5 text-[16px] leading-[1.5] text-soft">{t('paid.description', { plan: NAMES[plan] })}</p>
      </div>
    )
  }

  if (status?.status === 'expired' || status?.status === 'failed') {
    return (
      <div className="space-y-4">
        <Notice tone="error">{t(status.status)}</Notice>
        <Button className="w-full" onClick={() => setOrder(null)}>{t('tryAgain')}</Button>
      </div>
    )
  }

  const paymentUrl = order?.url ?? status?.payment_url

  if (order && !paymentUrl) {
    return (
      <div role="status" className="pb-3 text-center">
        <ObjectImage name="hourglass" className="mx-auto w-32" />
        <h3 className="mt-4 text-[24px] font-semibold tracking-[-0.03em]">{t('preparing.title')}</h3>
        <p className="mt-1.5 text-[16px] leading-[1.5] text-soft">{t('preparing.description')}</p>
        {create.error && <Notice tone="error">{t(`errors.${getErrorKey(create.error.message)}`)}</Notice>}
        <Button className="mt-6" onClick={createOrder} disabled={create.isPending} aria-busy={create.isPending}>{t('tryAgain')}</Button>
      </div>
    )
  }

  if (order && paymentUrl) {
    return (
      <div role="status" className="pb-3 text-center">
        <ObjectImage name="hourglass" className="mx-auto w-32" />
        <h3 className="mt-4 text-[24px] font-semibold tracking-[-0.03em]">{t('waiting.title')}</h3>
        <p className="mt-1.5 text-[16px] leading-[1.5] text-soft">{t('waiting.description')}</p>
        <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className={buttonClass({ className: 'mt-6' })}>{t('waiting.open')}<ExternalLink size={16} aria-hidden /></a>
      </div>
    )
  }

  return (
    <form onSubmit={pay} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-4 rounded-[24px] bg-white/[0.06] py-4 pl-5 pr-4">
        <div>
          <p className="text-[17px] font-semibold">{NAMES[plan]}</p>
          <p className="mt-0.5 text-[15px] tabular-nums text-soft">{t('perPeriod', { price })}</p>
        </div>
        <Button variant="quiet" size="sm" onClick={onBack}>{t('changePlan')}</Button>
      </div>
      <TextField
        id="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        label={t('phone.label')}
        placeholder="081234567890"
        hint={t('phone.hint')}
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        error={isPhoneWrong ? t('phone.error') : undefined}
      />
      {create.error && <Notice tone="error">{t(`errors.${getErrorKey(create.error.message)}`)}</Notice>}
      <Button type="submit" size="lg" className="w-full" disabled={create.isPending} aria-busy={create.isPending}>{t('pay', { price })}</Button>
      <p className="text-center text-[14px] text-faint">{t('methods')}</p>
    </form>
  )
}
