import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import { WrappedScreen } from './wrapped-screen'

const { save } = vi.hoisted(() => ({ save: vi.fn() }))
vi.mock('next/image', () => ({ default: () => null }))
vi.mock('../queries', () => ({
  useWrappedPreference: () => ({ data: null, isLoading: false }),
  useUpsertWrappedPreference: () => ({ mutate: save, isPending: false, error: null }),
}))
vi.mock('../use-story', () => ({
  useStory: () => ({
    isLoading: false,
    story: { days: 120, milestone: '100 days', mood: null, meetups: null, screenTime: null, goals: { totalSavedAllGoals: 1_250_000, totalGoalsCount: 2, goals: [] } },
  }),
}))
vi.mock('@/features/subscription/queries', () => ({ useMySubscription: () => ({ data: null }) }))
vi.mock('@/features/screen-time/components/tier-icon-card', () => ({ TierIconCard: () => null }))
vi.mock('@/features/relationship/space', () => ({ useSpace: () => ({ relationship: { id: 'r', name: 'Mia & Rio', started_at: '2026-01-01' } }) }))

describe('Wrapped on the free plan', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    render(<TestLocale locale="en"><WrappedScreen /></TestLocale>)
  })

  it('saves a style that is included', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Bold Wrapped' }))
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ relationshipId: 'r', templateId: 'bold', customColorPrimary: null }))
  })

  it('explains a locked style and does not save it', () => {
    fireEvent.click(screen.getByRole('button', { name: /Night/ }))
    expect(save).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'This style is in another plan' })).toBeInTheDocument()
  })

  it('saves which parts are on the card', () => {
    fireEvent.click(screen.getByRole('checkbox', { name: 'Savings' }))
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ showGoals: false, showMood: true }))
  })
})
