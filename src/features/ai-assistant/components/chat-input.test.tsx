import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import idMessages from "../../../../messages/id.json"
import enMessages from "../../../../messages/en.json"
import { fireEvent, render as rtlRender, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChatInput } from './chat-input'
function render(ui: ReactNode, locale: "id" | "en" = "id") {
  return rtlRender(<NextIntlClientProvider locale={locale} messages={locale === "en" ? enMessages : idMessages} timeZone="Asia/Jakarta">{ui}</NextIntlClientProvider>)
}
describe('ChatInput', () => {
  it('disables sending an empty message', () => {
    render(<ChatInput onSend={vi.fn()} isSending={false} />)
    expect(screen.getByRole('button', { name: 'Kirim pesan' })).toBeDisabled()
  })
  it('blocks whitespace-only messages', () => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} isSending={false} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '  ' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSend).not.toHaveBeenCalled()
  })
  it.each(['button', 'enter'])('sends trimmed text and clears input via %s', method => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} isSending={false} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '  Halo  ' } })
    if (method === 'button') fireEvent.click(screen.getByRole('button', { name: 'Kirim pesan' }))
    else fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSend).toHaveBeenCalledExactlyOnceWith('Halo')
    expect(input).toHaveValue('')
  })
  it('does not submit on Shift+Enter', () => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} isSending={false} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'Halo' } })
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
    expect(onSend).not.toHaveBeenCalled()
    expect(input).toHaveValue('Halo')
  })
  it('blocks submission while sending', () => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} isSending />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'Halo' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'Kirim pesan' })).toBeDisabled()
    expect(onSend).not.toHaveBeenCalled()
  })
  it('shows the limit state instead of the form', () => {
    render(<ChatInput onSend={vi.fn()} isSending={false} disabled disabledMessage="Limit reached" />)
    expect(screen.getByText('Limit reached')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
  it('starts with a picked example that can still be changed', () => {
    render(<ChatInput onSend={vi.fn()} isSending={false} initialText="How are we?" />)
    expect(screen.getByRole('textbox')).toHaveValue('How are we?')
    expect(screen.getByRole('button', { name: 'Kirim pesan' })).toBeEnabled()
  })
  it('renders the English input labels', () => {
    render(<ChatInput onSend={vi.fn()} isSending={false} />, 'en')
    expect(screen.getByPlaceholderText('Ask something...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
  })
  it('renders the English daily limit', () => {
    render(<ChatInput onSend={vi.fn()} isSending={false} disabled />, 'en')
    expect(screen.getByText('Daily message limit reached')).toBeInTheDocument()
  })
})
