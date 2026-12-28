import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import { CheckinForm } from './checkin-form'

vi.mock('next/image', () => ({ default: () => null }))
vi.mock('../queries', () => ({
  useUpsertCheckin: () => ({ mutate: vi.fn(), isPending: false, error: null }),
  useCheckinEditCountToday: () => ({ data: 0 }),
}))
vi.mock('@/features/subscription/queries', () => ({ useMySubscription: () => ({ data: null }) }))
vi.mock('@/features/relationship/space', () => ({ useSpace: () => ({ relationship: { id: 'r' }, partner: { name: 'Nadia' } }) }))

describe('Picking a mood', () => {
  it('tells the character which mood it was', () => {
    const onMoodChange = vi.fn()
    render(<TestLocale locale="en"><CheckinForm date="2026-12-04" existing={null} onMoodChange={onMoodChange} /></TestLocale>)
    for (const name of ['Happy', 'Sad', 'Tired']) fireEvent.click(screen.getByRole('radio', { name }))
    expect(onMoodChange.mock.calls).toEqual([['happy'], ['sad'], ['tired']])
  })
})
