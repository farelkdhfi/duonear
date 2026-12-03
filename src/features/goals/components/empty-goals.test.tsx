import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import EmptyGoals from './empty-goals'
vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }))
vi.mock('@/lib/use-rupiah', () => ({ useRupiah: () => ({ rupiahCompact: () => 'Rp1M' }) }))
describe('EmptyGoals', () => {
  it('displays the empty-state heading and description', () => {
    render(<EmptyGoals onCreate={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'goals.empty.title' })).toBeInTheDocument()
    expect(screen.getByText('goals.empty.description')).toBeInTheDocument()
  })
  it('disables unavailable filters', () => {
    render(<EmptyGoals onCreate={vi.fn()} />)
    for (const key of ['newest', 'under', 'over']) expect(screen.getByRole('button', { name: `goals.list.filters.${key}` })).toBeDisabled()
  })
  it('opens the create action', () => {
    const onCreate = vi.fn()
    render(<EmptyGoals onCreate={onCreate} />)
    fireEvent.click(screen.getByRole('button', { name: 'goals.list.createGoal' }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})
