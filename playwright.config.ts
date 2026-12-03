import { defineConfig, devices } from '@playwright/test'
if (process.env.DUONEAR_E2E_LOCAL !== '1' || process.env.NEXT_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:54321' || !process.env.SUPABASE_TEST_SERVICE_ROLE_KEY) {
  throw new Error('Run npm run test:e2e to initialize the local-only environment.')
}
export default defineConfig({
  testDir: './e2e', testMatch: '**/*.spec.ts', timeout: 90_000,
  expect: { timeout: 20_000 }, workers: 1, retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:3107', trace: 'off', screenshot: 'off', video: 'off', reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3107', url: 'http://127.0.0.1:3107/login', timeout: 180_000, reuseExistingServer: false },
})
