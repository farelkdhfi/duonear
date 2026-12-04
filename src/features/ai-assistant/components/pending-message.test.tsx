import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import idMessages from "../../../../messages/id.json"
import enMessages from "../../../../messages/en.json"
import { render as rtlRender, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PendingUserBubble, TypingIndicator } from './pending-message'
function render(ui: ReactNode, locale: "id" | "en" = "id") {
  return rtlRender(<NextIntlClientProvider locale={locale} messages={locale === "en" ? enMessages : idMessages} timeZone="Asia/Jakarta">{ui}</NextIntlClientProvider>)
}
describe('Pending message UI', () => {
  it('renders the pending user message as text', () => {
    render(<PendingUserBubble text="<b>Hello</b>" />)
    expect(screen.getByText('<b>Hello</b>')).toBeInTheDocument()
  })
  it('provides a label for the typing indicator', () => {
    render(<TypingIndicator />)
    expect(screen.getByLabelText('DUONEAR AI sedang mengetik')).toBeInTheDocument()
  })
  it('localizes the English typing indicator', () => {
    render(<TypingIndicator />, 'en')
    expect(screen.getByLabelText('DUONEAR AI is typing')).toBeInTheDocument()
  })
})
