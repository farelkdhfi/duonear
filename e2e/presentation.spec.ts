import { test, expect, prepareContext } from './fixtures'

test('Indonesian locale renders Indonesian login', async ({ page, context }) => {
  await prepareContext(context, 'id')
  await page.goto('/login')
  await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  await expect(page.locator('#email')).toBeVisible()
})
test('English locale renders English login', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})
test('mobile viewport displays usable login fields', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await expect(page.locator('#email')).toBeVisible()
  await expect(page.locator('#password')).toBeVisible()
  await expect(page.locator('form button[type=submit]')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
})
