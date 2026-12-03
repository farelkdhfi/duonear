import { test, expect, login, prepareContext } from './fixtures'

test('paired account opens dashboard and skips onboarding', async ({ page, accounts }) => {
  const [a] = await accounts.pair()
  await login(page, a)
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.goto('/onboarding')
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.goto('/login')
  await expect(page).toHaveURL(/\/dashboard$/)
})
test('two accounts create and join a relationship through onboarding', async ({ page, browser, accounts }) => {
  const a = await accounts.create(), b = await accounts.create()
  await login(page, a)
  await expect(page).toHaveURL(/\/onboarding$/)
  await page.getByRole('radio', { name: /Create a new relationship/ }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.locator('#relationshipName').fill('E2E Browser Couple')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.locator('#startedAt').fill('2024-01-01')
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  const code = await accounts.invite(a)
  const other = await browser.newContext()
  try {
    await prepareContext(other)
    const partner = await other.newPage()
    await login(partner, b)
    await expect(partner).toHaveURL(/\/onboarding$/)
    await partner.getByRole('radio', { name: /Join with a code/ }).click()
    await partner.getByRole('button', { name: 'Continue', exact: true }).click()
    await partner.locator('#inviteCode').fill(code)
    await partner.getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(partner).toHaveURL(/\/dashboard$/)
    expect(await accounts.invite(b)).toBe(code)
  } finally { await other.close() }
})
test('paired user can navigate to core feature routes', async ({ page, accounts }) => {
  const [a] = await accounts.pair()
  await login(page, a)
  await expect(page).toHaveURL(/\/dashboard$/)
  for (const path of ['/goals', '/notes', '/planner', '/check-in', '/subscription']) {
    const response = await page.goto(path)
    expect(response?.ok()).toBe(true)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.locator('body')).toBeVisible()
  }
})
