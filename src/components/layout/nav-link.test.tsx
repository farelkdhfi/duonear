import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NavLink } from './nav-link'

const mocks = vi.hoisted(() => ({ details: {} as Record<string, unknown> }))
vi.mock('next/navigation', () => ({ usePathname: () => '/goals/1' }))
vi.mock('@/features/relationship/queries', () => ({ useMyRelationshipDetails: () => mocks.details }))

describe('NavLink', () => {
  it('links to the page and marks the current one once both people joined', () => {
    mocks.details = { data: { members: [{}, {}] } }
    render(<><NavLink item="goals" className="">Goals</NavLink><NavLink item="notes" className="">Notes</NavLink></>)
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Notes' })).not.toHaveAttribute('aria-current')
  })
  it('is not a link while somebody is still missing', () => {
    mocks.details = { data: { members: [{}] } }
    render(<NavLink item="goals" className="">Goals</NavLink>)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('Goals')).toHaveAttribute('aria-disabled', 'true')
  })
})
