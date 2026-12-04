import { test, expect, login } from './fixtures'

test('paired subscription renders without hydration errors on fresh loads', async ({ page, accounts }) => {
  const errors: string[] = []
  const hydration = /hydration|hydrating|server rendered html|server-rendered html|minified react error #(?:418|423|425)/i
  page.on('pageerror', error => {
    if (hydration.test(error.message)) errors.push(error.message)
  })
  page.on('console', message => {
    if (message.type() === 'error' && hydration.test(message.text())) errors.push(message.text())
  })
  const [account] = await accounts.pair()
  await login(page, account)
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.locator('a[href="/subscription"]').first()).toBeAttached()
  for (const locale of ['en', 'id'] as const) {
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: locale, url: 'http://127.0.0.1:3107' }])
    await page.goto('/subscription')
    await expect(page.getByRole('heading', { name: locale === 'en' ? 'Your available features' : 'Fitur yang kamu punya' })).toBeVisible()
    await expect(page.getByText(locale === 'en' ? 'Loading subscription...' : 'Memuat langganan...')).toHaveCount(0)
    await page.goto('/draw-guess')
    await expect(page.getByText(locale === 'en' ? 'Take turns drawing and guessing' : 'Gantian menggambar, saling menebak')).toBeVisible()
  }
  expect(errors).toEqual([])
})
