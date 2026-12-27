import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import { PlannerCard } from './planner-card'

const mocks = vi.hoisted(() => ({ query: {} as Record<string, unknown> }))
vi.mock('@/features/planner/queries', () => ({ usePlannerEvents: () => mocks.query }))
// Image files are plain strings in tests, without the size next/image needs.
vi.mock('next/image', () => ({ default: () => null }))

const event = (id: string, event_date: string, start_time: string | null = null) =>
  ({ id, title: id, event_date, start_time, is_all_day: !start_time })
const view = () => render(<TestLocale locale="en"><PlannerCard relationshipId="r" /></TestLocale>)

describe('PlannerCard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Already June 16 in Jakarta, still June 15 in UTC.
    vi.setSystemTime(new Date('2026-06-15T18:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('shows the next three plans, counted in the time zone of the reader', () => {
    mocks.query = { data: [event('old', '2026-06-15'), event('today', '2026-06-16', '19:30:00'), event('next', '2026-06-17'), event('later', '2026-06-20'), event('fourth', '2026-07-01')] }
    view()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText(/^Today, 7:30/)).toBeInTheDocument()
    expect(screen.getByText('Tomorrow, all day')).toBeInTheDocument()
    expect(screen.queryByText('fourth')).not.toBeInTheDocument()
  })
  it('switches to past plans, newest first', () => {
    mocks.query = { data: [event('older', '2026-06-01'), event('newer', '2026-06-15')] }
    view()
    expect(screen.getByText('No plans yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Past' }))
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('newer'), expect.stringContaining('older'),
    ])
  })
  it('offers a retry when loading fails', () => {
    const refetch = vi.fn()
    mocks.query = { error: new Error('secret detail'), refetch }
    view()
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your plans")
    expect(screen.queryByText('secret detail')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledOnce()
  })
})
