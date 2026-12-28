import { ArrowUp } from 'lucide-react'
import { Button } from './button'
import { inputLook } from './field'

/** A message field that grows with the text. Enter sends, Shift and Enter starts a new line. */
export function ChatField({ label, placeholder, sendLabel, value, onChange, onSend, isBusy, autoFocus }: {
  label: string
  placeholder: string
  sendLabel: string
  value: string
  onChange: (value: string) => void
  /** Gets the text without spaces around it, and only when there is any. */
  onSend: (text: string) => void
  isBusy: boolean
  autoFocus?: boolean
}) {
  const text = value.trim()
  const canSend = !!text && !isBusy
  const send = (event: React.SyntheticEvent) => {
    event.preventDefault()
    if (canSend) onSend(text)
  }
  return (
    <form className="flex items-end gap-2" onSubmit={send}>
      <textarea
        aria-label={label}
        rows={1}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event)
        }}
        placeholder={placeholder}
        className={`field-sizing-content max-h-40 min-h-13 resize-none rounded-[26px] px-5 py-3.5 leading-[1.5] ${inputLook}`}
      />
      <Button type="submit" size="iconLg" disabled={!canSend} aria-label={sendLabel}><ArrowUp size={20} aria-hidden /></Button>
    </form>
  )
}
