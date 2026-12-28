import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// `server-only` melempar error kalau di-import di luar React Server Components
vi.mock('server-only', () => ({}))

// jsdom has the dialog element but not its methods. Tests in the node environment have neither.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
