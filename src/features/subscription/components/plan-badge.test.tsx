import type { ComponentPropsWithoutRef } from 'react'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MySubscription } from '../types'

vi.mock('../queries', () => ({ useMySubscription: vi.fn() }))
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: ComponentPropsWithoutRef<'a'>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

import { useMySubscription } from '../queries'
import { PlanBadge } from './plan-badge'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const DAY = 86_400_000

function sub(overrides: Partial<MySubscription> = {}): MySubscription {
  return {
    subscription_id: 's',
    relationship_id: 'r',
    status: 'active',
    plan_type: 'free',
    plan_name: 'Free',
    trial_ends_at: null,
    current_period_end: null,
    max_debate_messages_per_room: 3,
    max_debate_rooms_per_month: 3,
    max_active_countdowns: 1,
    max_mood_edits_per_day: 3,
    can_customize_share_template: false,
    trial_modal_seen: true,
    has_used_trial: false,
    expiry_warning_shown_at: null,
    ...overrides,
  }
}

function renderWith(data: MySubscription | null | undefined, isLoading = false) {
  vi.mocked(useMySubscription).mockReturnValue({ data, isLoading } as never)
  return render(<PlanBadge />)
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PlanBadge', () => {
  it('tidak menampilkan apa pun saat loading', () => {
    const { container } = renderWith(undefined, true)
    expect(container).toBeEmptyDOMElement()
  })

  it('Free: menampilkan Free dan ajakan Upgrade', () => {
    renderWith(sub())
    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.getByText('Upgrade to unlock more')).toBeInTheDocument()
  })

  it('tanpa subscription dianggap Free', () => {
    renderWith(null)
    expect(screen.getByText('Free')).toBeInTheDocument()
  })

  it('Plus aktif', () => {
    renderWith(sub({
      plan_type: 'plus',
      current_period_end: new Date(NOW.getTime() + 10 * DAY).toISOString()
    }))

    expect(screen.getByText('DUONEAR+')).toBeInTheDocument()
    expect(screen.getByText('Plus active')).toBeInTheDocument()
    expect(screen.queryByText(/Upgrade/i)).not.toBeInTheDocument()
  })

  it('Plus trial ditampilkan sebagai Trial', () => {
    renderWith(sub({
      plan_type: 'plus',
      status: 'trialing',
      trial_ends_at: new Date(
        NOW.getTime() + 3 * DAY
      ).toISOString()
    }))

    expect(screen.getByText('Trial')).toBeInTheDocument()
    expect(screen.getByText('Trial active')).toBeInTheDocument()
  })

  it('Pro aktif', () => {
    renderWith(sub({
      plan_type: 'pro',
      current_period_end: new Date(
        NOW.getTime() + 10 * DAY
      ).toISOString()
    }))

    expect(screen.getByText('DUONEAR+')).toBeInTheDocument()
    expect(screen.getByText('Pro active')).toBeInTheDocument()
    expect(screen.queryByText(/Upgrade/i)).not.toBeInTheDocument()
  })

  it('peringatan "N hari lagi" saat mendekati expired', () => {
    renderWith(sub({ plan_type: 'plus', current_period_end: new Date(NOW.getTime() + 20 * 3_600_000).toISOString() }))
    expect(screen.getByText('1 hari lagi')).toBeInTheDocument()
  })

  it('menampilkan Free ketika periode Pro sudah berakhir walaupun status masih active', () => {
    renderWith(
      sub({
        plan_type: 'pro',
        current_period_end: new Date(
          NOW.getTime() - 1000,
        ).toISOString(),
      }),
    )

    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(
      screen.getByText('Upgrade to unlock more'),
    ).toBeInTheDocument()

    expect(screen.queryByText('Pro')).not.toBeInTheDocument()
  })

  it('status expired kembali tampil sebagai Free walau plan_type masih pro', () => {
    renderWith(sub({ plan_type: 'pro', status: 'expired' }))

    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.getByText('Upgrade to unlock more')).toBeInTheDocument()
    expect(screen.queryByText('DUONEAR+')).not.toBeInTheDocument()
    expect(screen.queryByText('Pro active')).not.toBeInTheDocument()
  })

  it.each([
    sub(),
    sub({ plan_type: 'plus', current_period_end: new Date(NOW.getTime() + 10 * DAY).toISOString() }),
    sub({ plan_type: 'pro', current_period_end: new Date(NOW.getTime() + 10 * DAY).toISOString() }),
  ])('selalu mengarah ke /subscription', (data) => {
    renderWith(data)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/subscription')
  })
})
