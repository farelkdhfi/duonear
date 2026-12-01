
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const isWindows = process.platform === 'win32'

const mode = process.argv[2] ?? 'all'
const extraArgs = process.argv.slice(3)

function fail(message) {
    console.error(`\n[DUONEAR TEST] ${message}`)
    process.exit(1)
}

if (!['all', 'integration'].includes(mode)) {
    fail(`Mode testing tidak dikenal: ${mode}`)
}

console.log('[DUONEAR TEST] Memeriksa Supabase lokal...')

const statusOptions = {
    cwd: root,
    encoding: 'utf8',
    timeout: 30_000,
}

const status = isWindows
    ? spawnSync(
        'cmd.exe',
        ['/d', '/s', '/c', 'npx.cmd --no-install supabase status -o env'],
        statusOptions
    )
    : spawnSync(
        'npx',
        ['--no-install', 'supabase', 'status', '-o', 'env'],
        statusOptions
    )

if (status.error || status.status !== 0) {
    fail(
        'Supabase lokal belum siap. Jalankan Docker Desktop dan npx supabase start.'
    )
}

const config = {}

for (const line of status.stdout.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_]+)=(.*)$/)

    if (match) {
        config[match[1]] = match[2].trim().replace(/^"|"$/g, '')
    }
}

const url = config.API_URL
const anonKey = config.ANON_KEY
const serviceKey = config.SERVICE_ROLE_KEY

if (!url || !anonKey || !serviceKey) {
    fail('URL atau API keys Supabase lokal tidak ditemukan.')
}

if (url !== 'http://127.0.0.1:54321') {
    fail('URL Supabase bukan URL lokal yang diizinkan.')
}

try {
    const response = await fetch(`${url}/auth/v1/health`, {
        headers: {
            apikey: anonKey,
        },
        signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
        fail(`Supabase Auth tidak sehat: HTTP ${response.status}`)
    }
} catch {
    fail('Supabase Auth tidak dapat diakses.')
}

console.log('[DUONEAR TEST] Supabase lokal siap.')
console.log(`[DUONEAR TEST] Menjalankan mode: ${mode}\n`)

const vitestPath = resolve(
    root,
    'node_modules',
    'vitest',
    'vitest.mjs'
)

const args = [vitestPath, 'run']

if (mode === 'integration') {
    args.push('--project', 'integration')
}

args.push(...extraArgs)

const result = spawnSync(
    process.execPath,
    args,
    {
        cwd: root,
        stdio: 'inherit',
        env: {
            ...process.env,
            SUPABASE_TEST_URL: url,
            SUPABASE_TEST_ANON_KEY: anonKey,
            SUPABASE_TEST_SERVICE_ROLE_KEY: serviceKey,
        },
    }
)

if (result.error) {
    fail(result.error.message)
}

process.exit(result.status ?? 1)
