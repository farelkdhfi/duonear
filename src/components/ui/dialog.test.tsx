import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import { ConfirmDialog, Dialog } from './dialog'

const view = (ui: React.ReactNode) => render(<TestLocale locale="en">{ui}</TestLocale>)

describe('Dialog', () => {
  it('shows its content only while open, and stops the page from scrolling', () => {
    const { rerender } = view(<Dialog open onClose={() => {}} title="New plan">Content</Dialog>)
    expect(screen.getByRole('dialog', { name: 'New plan' })).toHaveTextContent('Content')
    expect(document.body.style.overflow).toBe('hidden')
    rerender(<TestLocale locale="en"><Dialog open={false} onClose={() => {}} title="New plan">Content</Dialog></TestLocale>)
    expect(screen.queryByText('Content')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })
  it('closes with the close button and with Escape', () => {
    const onClose = vi.fn()
    view(<Dialog open onClose={onClose} title="New plan" />)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('ConfirmDialog', () => {
  it('cannot be closed or confirmed twice while it is working', () => {
    const onClose = vi.fn(), onConfirm = vi.fn()
    view(<ConfirmDialog open isPending onClose={onClose} onConfirm={onConfirm} title="Delete?" confirmLabel="Deleting..." error="Try again" />)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Deleting...' }))
    expect(onClose).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Try again')
  })
})
