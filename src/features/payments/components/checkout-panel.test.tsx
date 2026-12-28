import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import { createTestQueryClient, renderWithQuery } from '@/tests/helpers/render'

vi.mock('next/image', () => ({ default: () => null }))
vi.mock('../api', () => ({
  createPayment: vi.fn(),
  getPaymentStatus: vi.fn(),
}))

// kunci query langganan yang di-invalidate setelah bayar
vi.mock('@/features/subscription/queries', () => ({
  subscriptionKeys: { mine: () => ['subscription', 'mine'] },
}))

import { createPayment, getPaymentStatus } from '../api'
import CheckoutPanel from './checkout-panel'

const created = {
  order_id: 'DNR-1',
  payment_url: 'https://mayar.id/pay/abc',
  expires_at: '2030-01-01T00:00:00.000Z',
  amount: 17999,
  plan_type: 'plus' as const,
}

const statusOf = (status: 'pending' | 'paid' | 'expired' | 'failed') => ({
  order_id: 'DNR-1',
  status,
  plan_type: 'plus' as const,
  paid_at: status === 'paid' ? '2030-01-01T00:00:00.000Z' : null,
  payment_url: created.payment_url,
  expires_at: created.expires_at,
})

function renderPanel(
  props: Partial<React.ComponentProps<typeof CheckoutPanel>> = {},
  client = createTestQueryClient(),
  locale: 'id' | 'en' = 'id',
) {
  const onBack = vi.fn()
  const onClose = vi.fn()
  const utils = renderWithQuery(
    <TestLocale locale={locale}><CheckoutPanel plan="plus" onBack={onBack} onClose={onClose} {...props} /></TestLocale>,
    client,
  )
  return { onBack, onClose, ...utils }
}

describe('CheckoutPanel', () => {
  beforeEach(() => {
    vi.mocked(createPayment).mockReset()
    vi.mocked(getPaymentStatus).mockReset()
    vi.spyOn(window, 'open').mockImplementation(() => null)
  })

  describe('form', () => {
    it('localizes the checkout and invalid phone feedback in English', async () => {
      renderPanel({}, createTestQueryClient(), 'en')
      await userEvent.type(screen.getByLabelText(/phone number/i), '123')
      await userEvent.click(screen.getByRole('button', { name: /pay/i }))
      expect(screen.getByText(/enter a valid phone number/i)).toBeInTheDocument()
      expect(createPayment).not.toHaveBeenCalled()
    })
    it('menampilkan nama paket dan harga', () => {
      renderPanel({ plan: 'plus' })
      expect(screen.getByText('DUONEAR Plus')).toBeInTheDocument()
      expect(screen.getAllByText(/17\.999/).length).toBeGreaterThan(0)
    })

    it('menampilkan harga Pro untuk paket Pro', () => {
      renderPanel({ plan: 'pro' })
      expect(screen.getByText('DUONEAR Pro')).toBeInTheDocument()
      expect(screen.getAllByText(/25\.999/).length).toBeGreaterThan(0)
    })

    it('tombol "Ganti paket" memanggil onBack', async () => {
      const { onBack } = renderPanel()
      await userEvent.click(screen.getByRole('button', { name: /ganti paket/i }))
      expect(onBack).toHaveBeenCalledTimes(1)
    })

    it('menolak nomor HP tidak valid tanpa memanggil API', async () => {
      renderPanel()
      await userEvent.type(screen.getByLabelText(/nomor hp/i), '123')
      await userEvent.click(screen.getByRole('button', { name: /bayar/i }))

      expect(screen.getByText(/nomor hp yang valid/i)).toBeInTheDocument()
      expect(createPayment).not.toHaveBeenCalled()
    })

    it.each(['081234567890', '+6281234567890', '0812-3456-7890'])(
      'menerima format nomor %s',
      async (phone) => {
        vi.mocked(createPayment).mockResolvedValue(created)
        vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('pending'))
        renderPanel()

        await userEvent.type(screen.getByLabelText(/nomor hp/i), phone)
        await userEvent.click(screen.getByRole('button', { name: /bayar/i }))

        await waitFor(() => expect(createPayment).toHaveBeenCalledTimes(1))
        expect(vi.mocked(createPayment).mock.calls[0][0]).toEqual({ plan: 'plus', phone })
      },
    )

    it('menampilkan pesan error dari server', async () => {
      vi.mocked(createPayment).mockRejectedValue(new Error('Paket Pro kamu masih aktif.'))
      renderPanel()

      await userEvent.type(screen.getByLabelText(/nomor hp/i), '081234567890')
      await userEvent.click(screen.getByRole('button', { name: /bayar/i }))

      expect(await screen.findByText('Paket Pro kamu masih aktif.')).toBeInTheDocument()
    })
  })

  describe('setelah pesanan dibuat', () => {
    async function submit(client = createTestQueryClient()) {
      vi.mocked(createPayment).mockResolvedValue(created)
      const view = renderPanel({}, client)
      await userEvent.type(screen.getByLabelText(/nomor hp/i), '081234567890')
      await userEvent.click(screen.getByRole('button', { name: /bayar/i }))
      return view
    }

    it('membuka halaman pembayaran di tab baru dan menampilkan status menunggu', async () => {
      vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('pending'))
      await submit()

      expect(await screen.findByText(/menunggu pembayaran/i)).toBeInTheDocument()
      expect(window.open).toHaveBeenCalledWith(
        'https://mayar.id/pay/abc',
        '_blank',
        'noopener,noreferrer',
      )

      const link = screen.getByRole('link', { name: /buka halaman pembayaran/i })
      expect(link).toHaveAttribute('href', 'https://mayar.id/pay/abc')
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    })

    it('menampilkan sukses, meng-invalidate langganan, lalu menutup panel', async () => {
      vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('paid'))
      // spy harus dipasang SEBELUM render, karena invalidasi terjadi begitu status paid terbaca
      const client = createTestQueryClient()
      const invalidate = vi.spyOn(client, 'invalidateQueries')
      const { onClose } = await submit(client)

      expect(await screen.findByText(/pembayaran berhasil/i)).toBeInTheDocument()

      await waitFor(() =>
        expect(invalidate).toHaveBeenCalledWith({ queryKey: ['subscription', 'mine'] }),
      )

      // panel menutup sendiri setelah jeda singkat
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 4000 })
    })

    it('status expired: menawarkan coba lagi dan kembali ke form', async () => {
      vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('expired'))
      await submit()

      expect(await screen.findByText(/kedaluwarsa/i)).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }))

      expect(screen.getByLabelText(/nomor hp/i)).toBeInTheDocument()
    })

    it('status failed menampilkan pesan gagal', async () => {
      vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('failed'))
      await submit()

      expect(await screen.findByText(/pembayaran gagal/i)).toBeInTheDocument()
    })

    it('waits when the link is not ready, then shows it without opening a tab', async () => {
      vi.mocked(createPayment).mockResolvedValue({ ...created, payment_url: null })
      vi.mocked(getPaymentStatus).mockResolvedValue({ ...statusOf('pending'), payment_url: null })
      const client = createTestQueryClient()
      renderPanel({}, client)
      await userEvent.type(screen.getByLabelText(/nomor hp/i), '081234567890')
      await userEvent.click(screen.getByRole('button', { name: /bayar/i }))

      expect(await screen.findByText(/menyiapkan pembayaran/i)).toBeInTheDocument()
      expect(window.open).not.toHaveBeenCalled()

      vi.mocked(getPaymentStatus).mockResolvedValue(statusOf('pending'))
      await client.invalidateQueries({ queryKey: ['payments', 'status', 'DNR-1'] })
      expect(await screen.findByRole('link', { name: /buka halaman pembayaran/i })).toHaveAttribute('href', created.payment_url)
    })

    it('can ask for the missing link again with the same details', async () => {
      vi.mocked(createPayment).mockResolvedValueOnce({ ...created, payment_url: null }).mockResolvedValueOnce(created)
      vi.mocked(getPaymentStatus).mockResolvedValue({ ...statusOf('pending'), payment_url: null })
      renderPanel()
      await userEvent.type(screen.getByLabelText(/nomor hp/i), '081234567890')
      await userEvent.click(screen.getByRole('button', { name: /bayar/i }))
      await userEvent.click(await screen.findByRole('button', { name: /coba lagi/i }))

      expect(await screen.findByRole('link', { name: /buka halaman pembayaran/i })).toBeInTheDocument()
      expect(vi.mocked(createPayment).mock.calls[1][0]).toEqual({ plan: 'plus', phone: '081234567890' })
    })
  })
})
