import { test as base, expect, type Page, type BrowserContext } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
const app = 'http://127.0.0.1:3107'
const url = 'http://127.0.0.1:54321'
export const password = 'Local-E2E-password-123!'
export type Account = { id: string; email: string }
export async function prepareContext(context: BrowserContext, locale = 'en') {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: locale, url: app }])
  await context.route('**/*', route => {
    const target = new URL(route.request().url())
    return [app, url].includes(target.origin) ? route.continue() : route.abort()
  })
}
export async function login(page: Page, account: Account) {
  await page.goto('/login')
  await page.locator('#email').fill(account.email)
  await page.locator('#password').fill(password)
  await page.locator('form button[type=submit]').click()
}
export const test = base.extend<{ accounts: { create: () => Promise<Account>; pair: () => Promise<[Account, Account]>; invite: (account: Account) => Promise<string> } }>({
  context: async ({ context }, provideFixture) => { await prepareContext(context); await provideFixture(context) },
  accounts: async ({}, provideFixture) => {
    if (process.env.SUPABASE_TEST_URL !== url) throw new Error('Local database required')
    const options = { auth: { persistSession: false, autoRefreshToken: false } }
    const admin = createClient(url, process.env.SUPABASE_TEST_SERVICE_ROLE_KEY!, options)
    const ids: string[] = []
    const relationships = new Set<string>()
    async function create() {
      const token = randomUUID().replace(/-/g, '').slice(0, 16)
      const email = `e2e-${token}@example.test`
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (error || !data.user) throw new Error(`Fixture account failed: ${error?.message}`)
      const id = data.user.id; ids.push(id)
      const profile = await admin.from('profiles').upsert({ id, username: `e2e_${token}`, display_name: `E2E ${token.slice(0, 6)}` })
      if (profile.error) throw profile.error
      return { id, email }
    }
    async function signed(account: Account) {
      const client = createClient(url, process.env.SUPABASE_TEST_ANON_KEY!, options)
      const { error } = await client.auth.signInWithPassword({ email: account.email, password })
      if (error) throw error
      return client
    }
    async function pair(): Promise<[Account, Account]> {
      const a = await create(), b = await create()
      const ac = await signed(a), bc = await signed(b)
      const { data, error } = await ac.rpc('create_relationship', { p_relationship_name: 'E2E Couple', p_started_at: '2024-01-01' })
      if (error) throw error
      relationships.add(data.id)
      const joined = await bc.rpc('join_relationship', { p_invite_code: data.invite_code })
      if (joined.error) throw joined.error
      return [a, b]
    }
    async function invite(account: Account) {
      if (!ids.includes(account.id)) throw new Error('Unknown fixture account')
      const member = await admin.from('relationship_members').select('relationship_id').eq('user_id', account.id).single()
      if (member.error) throw member.error
      relationships.add(member.data.relationship_id)
      const rel = await admin.from('relationships').select('invite_code').eq('id', member.data.relationship_id).single()
      if (rel.error) throw rel.error
      return rel.data.invite_code as string
    }
    try { await provideFixture({ create, pair, invite }) } finally {
      const errors: string[] = []
      if (ids.length) {
        const members = await admin.from('relationship_members').select('relationship_id').in('user_id', ids)
        if (members.error) errors.push(members.error.message)
        for (const row of members.data ?? []) relationships.add(row.relationship_id)
        for (const id of relationships) {
          const result = await admin.from('relationships').delete().eq('id', id)
          if (result.error) errors.push(result.error.message)
        }
        for (const id of ids) {
          const result = await admin.auth.admin.deleteUser(id)
          if (result.error) errors.push(result.error.message)
        }
      }
      if (errors.length) throw new Error(`Fixture cleanup failed: ${errors.join('; ')}`)
    }
  },
})
export { expect }
