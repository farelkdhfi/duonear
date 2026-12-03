import { test, expect, login } from './fixtures'

test('guest is redirected from dashboard to login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login\?redirectTo=%2Fdashboard$/)
  await expect(page.locator('#email')).toBeVisible()
})
test('guest cannot open protected feature routes', async ({ page }) => {
  for (const path of ['/goals', '/notes', '/planner', '/subscription']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login\?/)
    expect(new URL(page.url()).searchParams.get('redirectTo')).toBe(path)
  }
})
test('login form toggles password visibility', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('#password')).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.locator('#password')).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(page.locator('#password')).toHaveAttribute('type', 'password')
})
test('wrong password displays translated error', async ({ page, accounts }) => {
  const account = await accounts.create()
  await page.goto('/login')
  await page.locator('#email').fill(account.email)
  await page.locator('#password').fill('Wrong-password-123!')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByText('Incorrect email or password', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})
test('valid account without relationship goes to onboarding', async ({ page, accounts }) => {
  await login(page, await accounts.create())
  await expect(page).toHaveURL(/\/onboarding$/)
  await expect(page.getByRole('radio', { name: /Create a new relationship/ })).toBeVisible()
})
test('register link opens signup and validates short username', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Sign up', exact: true }).click()
  await expect(page).toHaveURL(/\/register$/)
  await page.getByRole('button', { name: 'Sign up with email' }).click()
  await page.locator('#username').fill('ab')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('#username')).toBeVisible()
  await expect(page.locator('#displayName')).toHaveCount(0)
})
