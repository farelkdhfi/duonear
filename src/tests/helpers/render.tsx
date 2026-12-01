
import type { ReactElement, ReactNode } from 'react'
import { render } from '@testing-library/react'
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export function renderWithQuery(
  ui: ReactElement,
  client = createTestQueryClient(),
) {
  const wrapper = ({
    children,
  }: {
    children: ReactNode
  }) => (
    <QueryClientProvider client={client}>
      {children}
    </QueryClientProvider>
  )

  return {
    client,
    ...render(ui, { wrapper }),
  }
}
