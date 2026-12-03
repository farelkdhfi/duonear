import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getActivePlanType,
  getDaysUntilExpiry,
  getTrialDaysLeft,
  isNearingExpiry,
  isOnTrial,
  isPlusOrAbove,
  isPro,
  planLabels,
  shouldShowExpiryWarning,
} from './utils'
import type { MySubscription } from './types'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const iso = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString()

function makeSub(overrides: Partial<MySubscription> = {}): MySubscription {
  return {
    subscription_id: 'sub-1',
    relationship_id: 'rel-1',
    status: 'active',
    plan_type: 'plus',
    plan_name: 'Duora Plus',
    trial_ends_at: null,
    current_period_end: iso(10 * DAY),
    max_debate_messages_per_room: 10,
    max_debate_rooms_per_month: 10,
    max_active_countdowns: 3,
    max_mood_edits_per_day: 10,
    can_customize_share_template: true,
    trial_modal_seen: true,
    has_used_trial: false,
    expiry_warning_shown_at: null,
    ...overrides,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getActivePlanType', () => {
  it('free kalau subscription tidak ada', () => {
    expect(getActivePlanType(null)).toBe('free')
  })

  it('mengembalikan plan_type kalau status active', () => {
    expect(getActivePlanType(makeSub({ plan_type: 'pro' }))).toBe('pro')
  })

  it('mengembalikan plan_type kalau sedang trialing', () => {
    expect(
      getActivePlanType(
        makeSub({
          status: 'trialing',
          plan_type: 'plus',
          trial_ends_at: iso(DAY),
        }),
      ),
    ).toBe('plus')
  })

  it.each(['expired', 'canceled'] as const)(
    'jatuh ke free walau plan_type masih pro, kalau status %s',
    (status) => {
      expect(getActivePlanType(makeSub({ status, plan_type: 'pro' }))).toBe('free')
    },
  )
})

describe('isPlusOrAbove / isPro', () => {
  it('free bukan plus atau pro', () => {
    const sub = makeSub({ plan_type: 'free' })
    expect(isPlusOrAbove(sub)).toBe(false)
    expect(isPro(sub)).toBe(false)
  })

  it('plus: plusOrAbove true, pro false', () => {
    const sub = makeSub({ plan_type: 'plus' })
    expect(isPlusOrAbove(sub)).toBe(true)
    expect(isPro(sub)).toBe(false)
  })

  it('pro: keduanya true', () => {
    const sub = makeSub({ plan_type: 'pro' })
    expect(isPlusOrAbove(sub)).toBe(true)
    expect(isPro(sub)).toBe(true)
  })

  it('pro yang expired tidak dianggap pro', () => {
    const sub = makeSub({ plan_type: 'pro', status: 'expired' })
    expect(isPlusOrAbove(sub)).toBe(false)
    expect(isPro(sub)).toBe(false)
  })

  it('null aman', () => {
    expect(isPlusOrAbove(null)).toBe(false)
    expect(isPro(null)).toBe(false)
  })
})

describe('isOnTrial', () => {
  it('true hanya untuk status trialing', () => {
    expect(isOnTrial(makeSub({ status: 'trialing' }))).toBe(true)
    expect(isOnTrial(makeSub({ status: 'active' }))).toBe(false)
    expect(isOnTrial(null)).toBe(false)
  })
})

describe('getTrialDaysLeft', () => {
  it('0 kalau tidak ada trial_ends_at', () => {
    expect(getTrialDaysLeft(makeSub({ trial_ends_at: null }))).toBe(0)
    expect(getTrialDaysLeft(null)).toBe(0)
  })

  it('membulatkan ke atas', () => {
    expect(getTrialDaysLeft(makeSub({ trial_ends_at: iso(2 * DAY + HOUR) }))).toBe(3)
    expect(getTrialDaysLeft(makeSub({ trial_ends_at: iso(HOUR) }))).toBe(1)
  })

  it('0 kalau sudah lewat', () => {
    expect(getTrialDaysLeft(makeSub({ trial_ends_at: iso(-HOUR) }))).toBe(0)
  })
})

describe('getDaysUntilExpiry', () => {
  it('null kalau tidak ada subscription atau tanggal akhir', () => {
    expect(getDaysUntilExpiry(null)).toBeNull()
    expect(getDaysUntilExpiry(makeSub({ current_period_end: null }))).toBeNull()
  })

  it('memakai trial_ends_at untuk trialing', () => {
    const sub = makeSub({
      status: 'trialing',
      trial_ends_at: iso(2 * DAY),
      current_period_end: iso(30 * DAY),
    })
    expect(getDaysUntilExpiry(sub)).toBe(2)
  })

  it('memakai current_period_end untuk active', () => {
    const sub = makeSub({
      status: 'active',
      trial_ends_at: iso(1 * DAY),
      current_period_end: iso(5 * DAY),
    })
    expect(getDaysUntilExpiry(sub)).toBe(5)
  })

  it('0 kalau sudah lewat', () => {
    expect(getDaysUntilExpiry(makeSub({ current_period_end: iso(-DAY) }))).toBe(0)
  })
})

describe('isNearingExpiry', () => {
  it('true kalau sisa <= 1 hari dan status aktif', () => {
    expect(isNearingExpiry(makeSub({ current_period_end: iso(5 * HOUR) }))).toBe(true)
    expect(isNearingExpiry(makeSub({ current_period_end: iso(DAY) }))).toBe(true)
  })

  it('false kalau masih jauh', () => {
    expect(isNearingExpiry(makeSub({ current_period_end: iso(3 * DAY) }))).toBe(false)
  })

  it('false kalau status expired walau tanggal sudah dekat/lewat', () => {
    expect(isNearingExpiry(makeSub({ status: 'expired', current_period_end: iso(-HOUR) }))).toBe(false)
  })

  it('false untuk null', () => {
    expect(isNearingExpiry(null)).toBe(false)
  })
})

describe('shouldShowExpiryWarning', () => {
  it('false kalau belum dekat expired', () => {
    expect(shouldShowExpiryWarning(makeSub({ current_period_end: iso(5 * DAY) }))).toBe(false)
  })

  it('true kalau dekat expired dan belum pernah ditampilkan', () => {
    const sub = makeSub({ current_period_end: iso(5 * HOUR), expiry_warning_shown_at: null })
    expect(shouldShowExpiryWarning(sub)).toBe(true)
  })

  it('false kalau warning sudah ditampilkan untuk periode ini', () => {
    const sub = makeSub({
      current_period_end: iso(5 * HOUR),
      expiry_warning_shown_at: iso(-HOUR), // baru saja
    })
    expect(shouldShowExpiryWarning(sub)).toBe(false)
  })

  it('true lagi kalau warning terakhir berasal dari periode lama', () => {
    const sub = makeSub({
      current_period_end: iso(5 * HOUR),
      expiry_warning_shown_at: iso(-20 * DAY), // jauh sebelum expiry sekarang
    })
    expect(shouldShowExpiryWarning(sub)).toBe(true)
  })

  it('false untuk null', () => {
    expect(shouldShowExpiryWarning(null)).toBe(false)
  })
})

describe('planLabels', () => {
  it('memetakan semua plan', () => {
    expect(planLabels).toEqual({ free: 'Free', plus: 'Plus', pro: 'Pro' })
  })
})

describe('subscription expiration boundaries', () => {
  it.each(['plus', 'pro'] as const)(
    'rejects expired active %s',
    plan => {
      expect(
        getActivePlanType(
          makeSub({
            plan_type: plan,
            status: 'active',
            current_period_end: iso(-DAY),
          }),
        ),
      ).toBe('free')
    },
  )

  it('rejects expired trial', () => {
    expect(
      getActivePlanType(
        makeSub({
          status: 'trialing',
          trial_ends_at: iso(-DAY),
        }),
      ),
    ).toBe('free')
  })

  it('rejects subscription at exact expiry', () => {
    expect(
      getActivePlanType(
        makeSub({
          current_period_end: iso(0),
        }),
      ),
    ).toBe('free')
  })

  it('rejects invalid expiration date', () => {
    expect(
      getActivePlanType(
        makeSub({
          current_period_end: 'invalid',
        }),
      ),
    ).toBe('free')
  })

  it('rejects paid plan without expiration', () => {
    expect(
      getActivePlanType(
        makeSub({
          current_period_end: null,
        }),
      ),
    ).toBe('free')
  })

  it('rejects trial without expiration', () => {
    expect(
      getActivePlanType(
        makeSub({
          status: 'trialing',
          trial_ends_at: null,
        }),
      ),
    ).toBe('free')
  })

  it('preserves active Free plan without expiration', () => {
    expect(
      getActivePlanType(
        makeSub({
          plan_type: 'free',
          current_period_end: null,
        }),
      ),
    ).toBe('free')
  })
})