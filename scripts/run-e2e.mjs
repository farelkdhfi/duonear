import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { createServer } from 'node:net'
const root = fileURLToPath(new URL('../', import.meta.url))
function fail(message) { console.error(`[DUONEAR E2E] ${message}`); process.exit(1) }
const options = { cwd: root, encoding: 'utf8', timeout: 30000 }
const status = process.platform === 'win32'
  ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npx.cmd --no-install supabase status -o env'], options)
  : spawnSync('npx', ['--no-install', 'supabase', 'status', '-o', 'env'], options)
if (status.error || status.status !== 0) fail('Jalankan Docker dan Supabase lokal terlebih dahulu.')
const config = Object.fromEntries(status.stdout.split(/\r?\n/).flatMap(line => {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  return m ? [[m[1], m[2].trim().replace(/^"|"$/g, '')]] : []
}))
const url = config.API_URL, anon = config.ANON_KEY, service = config.SERVICE_ROLE_KEY
if (url !== 'http://127.0.0.1:54321' || !anon || !service) fail('Konfigurasi Supabase lokal tidak valid.')
try {
  const health = await fetch(`${url}/auth/v1/health`, { headers: { apikey: anon }, signal: AbortSignal.timeout(10000) })
  if (!health.ok) fail('Supabase Auth lokal belum sehat.')
  await new Promise((resolve, reject) => {
    const server = createServer(); server.once('error', reject)
    server.listen(3107, '127.0.0.1', () => server.close(resolve))
  })
} catch { fail('Supabase tidak sehat atau port E2E 3107 sudah digunakan.') }
const result = spawnSync(process.execPath, [resolve(root, 'node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2)], {
  cwd: root, stdio: 'inherit', env: { ...process.env,
    DUONEAR_E2E_LOCAL: '1', NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: anon, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
    SUPABASE_SERVICE_ROLE_KEY: service, SUPABASE_TEST_URL: url,
    SUPABASE_TEST_ANON_KEY: anon, SUPABASE_TEST_SERVICE_ROLE_KEY: service,
  }
})
if (result.error) fail(result.error.message)
process.exit(result.status ?? 1)
