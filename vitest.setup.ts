import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// `server-only` melempar error kalau di-import di luar React Server Components
vi.mock('server-only', () => ({}))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
