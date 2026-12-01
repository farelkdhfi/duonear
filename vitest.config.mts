
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  resolve: {
    tsconfigPaths: true,
  },

  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [
            'node_modules/**',
            '.next/**',
            'src/tests/integration/**',
          ],
          clearMocks: true,
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          environment: 'node',
          include: [
            'src/tests/integration/**/*.test.ts',
          ],
          testTimeout: 30_000,
          hookTimeout: 60_000,
          fileParallelism: false,
        },
      },
    ],

    coverage: {
      provider: 'v8',
      include: [
        'src/features/**/*.{ts,tsx}',
        'src/lib/**/*.ts',
        'src/app/api/**/*.ts',
      ],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/types.ts',
        'src/tests/**',
      ],
      reporter: ['text', 'html', 'json'],
      reportsDirectory: './coverage',
    },
  },
})
