import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Helper untuk integration test terhadap Supabase LOKAL (supabase start).
 * JANGAN diarahkan ke project produksi: test ini membuat dan menghapus user/data.
 */

const url = process.env.SUPABASE_TEST_URL
const anonKey = process.env.SUPABASE_TEST_ANON_KEY
const serviceKey = process.env.SUPABASE_TEST_SERVICE_ROLE_KEY

if (!url || !anonKey || !serviceKey) {
  throw new Error(
    [
      'Environment integration testing belum dikonfigurasi.',
      'Pastikan Supabase lokal berjalan.',
      'SUPABASE_TEST_URL, SUPABASE_TEST_ANON_KEY,',
      'dan SUPABASE_TEST_SERVICE_ROLE_KEY wajib tersedia.',
    ].join(' ')
  )
}

const parsed = new URL(url)

const allowedHosts = [
  'localhost',
  '127.0.0.1',
  '[::1]',
]

if (
  parsed.protocol !== 'http:' ||
  !allowedHosts.includes(parsed.hostname) ||
  parsed.port !== '54321' ||
  parsed.pathname !== '/' ||
  parsed.username ||
  parsed.password ||
  parsed.search ||
  parsed.hash
) {
  throw new Error(
    'Integration testing hanya diizinkan menggunakan Supabase lokal pada port 54321.'
  )
}

export const integrationReady = true


const opts = { auth: { persistSession: false, autoRefreshToken: false } }

export function adminClient(): SupabaseClient {
  return createClient(url!, serviceKey!, opts)
}

export interface TestUser {
  id: string
  email: string
  client: SupabaseClient
}

const PASSWORD = 'Test-password-123!'
const uid = () => Math.random().toString(36).slice(2, 10)

export async function createTestUser(admin: SupabaseClient, label: string): Promise<TestUser> {
  const email = `it-${label}-${uid()}@example.test`

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  })
  if (error || !data.user) throw new Error(`createUser gagal: ${error?.message}`)

  // aman dipanggil walau project punya trigger pembuat profil
  const { error: profileError } = await admin.from('profiles').upsert({
    id: data.user.id,
    username: `it_${label}_${uid()}`,
    display_name: `Test ${label}`,
  })
  if (profileError) throw new Error(`profil gagal: ${profileError.message}`)

  const client = createClient(url!, anonKey!, opts)
  const { error: signInError } = await client.auth.signInWithPassword({ email, password: PASSWORD })
  if (signInError) throw new Error(`signIn gagal: ${signInError.message}`)

  return { id: data.user.id, email, client }
}

export interface TestCouple {
  relationshipId: string
  a: TestUser
  b: TestUser
}

export async function createTestCouple(admin: SupabaseClient): Promise<TestCouple> {
  const a = await createTestUser(admin, 'a')
  const b = await createTestUser(admin, 'b')

  const { data: rel, error } = await a.client.rpc('create_relationship', {
    p_relationship_name: `IT couple ${uid()}`,
    p_started_at: '2024-01-01',
  })
  if (error) throw new Error(`create_relationship gagal: ${error.message}`)

  const { error: joinError } = await b.client.rpc('join_relationship', {
    p_invite_code: rel.invite_code,
  })
  if (joinError) throw new Error(`join_relationship gagal: ${joinError.message}`)

  return { relationshipId: rel.id, a, b }
}

export async function cleanupCouple(admin: SupabaseClient, couple: TestCouple | undefined) {
  if (!couple) return
  await admin.from('relationships').delete().eq('id', couple.relationshipId)
  await admin.auth.admin.deleteUser(couple.a.id)
  await admin.auth.admin.deleteUser(couple.b.id)
}
