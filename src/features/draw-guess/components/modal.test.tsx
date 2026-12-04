import { fireEvent, render as rtlRender, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Modal from './modal'
import type { ReactNode } from 'react'
import { TestLocale } from '@/tests/helpers/locale'
function render(ui: ReactNode, locale: 'id' | 'en' = 'id') { return rtlRender(<TestLocale locale={locale}>{ui}</TestLocale>) }
describe('Draw modal', () => {
  it('does not render while closed', () => {
    render(<Modal open={false} label="Game" onClose={vi.fn()}>Content</Modal>)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('renders an accessible dialog with its content', () => {
    render(<Modal open label="Game" onClose={vi.fn()}>Content</Modal>)
    expect(screen.getByRole('dialog', { name: 'Game' })).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByText('Content')).toBeInTheDocument()
  })
  it('closes on Escape but not other keys', () => {
    const onClose = vi.fn()
    render(<Modal open label="Game" onClose={onClose}>Content</Modal>)
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it.each([0, 1])('closes using dismiss button %i', index => {
    const onClose = vi.fn()
    render(<Modal open label="Game" onClose={onClose}>Content</Modal>)
    fireEvent.click(screen.getAllByRole('button', { name: 'Tutup' })[index])
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('localizes both dismiss buttons in English', () => {
    render(<Modal open label="Game" onClose={vi.fn()}>Content</Modal>, 'en')
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2)
  })
  it('restores scroll and removes the Escape listener on unmount', () => {
    const onClose = vi.fn()
    const previous = document.body.style.overflow
    const { unmount } = render(<Modal open label="Game" onClose={onClose}>Content</Modal>)
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe(previous)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
