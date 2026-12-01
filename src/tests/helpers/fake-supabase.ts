import { vi } from 'vitest'

type Result = { data?: unknown; error?: unknown; count?: number | null }
type Op = 'select' | 'insert' | 'update' | 'delete' | 'upsert'
type Resolver = Result | ((call: Call) => Result)

export interface Call {
  table: string
  op: Op
  payload?: unknown
  filters: Array<[string, ...unknown[]]>
}

/**
 * Supabase client palsu yang bisa dirantai (chainable).
 * Hasil diatur lewat kunci "<tabel>.<operasi>", contoh: "payments.insert".
 * RPC memakai kunci "rpc.<nama_function>".
 * Kunci yang tidak diatur mengembalikan { data: null, error: null }.
 */
export function createFakeSupabase(
  config: Record<string, Resolver> = {},
  user: { id: string; email?: string } | null = null,
) {
  const calls: Call[] = []
  const rpcCalls: Array<{ name: string; args: unknown }> = []

  function resolve(key: string, call: Call): Result {
    const entry = config[key]
    const result = typeof entry === 'function' ? entry(call) : entry
    return { data: null, error: null, ...(result ?? {}) }
  }

  function from(table: string) {
    const call: Call = { table, op: 'select', filters: [] }
    let opLocked = false
    calls.push(call)

    const setOp = (op: Op, payload?: unknown) => {
      call.op = op
      call.payload = payload
      opLocked = true
      return builder
    }

    const filter = (name: string) =>
      (...args: unknown[]) => {
        call.filters.push([name, ...args])
        return builder
      }

    const finish = () => resolve(`${table}.${call.op}`, call)

    const builder: any = {
      insert: (p: unknown) => setOp('insert', p),
      update: (p: unknown) => setOp('update', p),
      upsert: (p: unknown) => setOp('upsert', p),
      delete: () => setOp('delete'),
      // select() setelah insert/update hanya meminta data kembali, bukan operasi baru
      select: (..._a: unknown[]) => {
        if (!opLocked) call.op = 'select'
        return builder
      },
      single: () => Promise.resolve(finish()),
      maybeSingle: () => Promise.resolve(finish()),
      then: (onOk: any, onErr: any) => Promise.resolve(finish()).then(onOk, onErr),
    }

    for (const name of ['eq', 'neq', 'in', 'gt', 'gte', 'lt', 'lte', 'not', 'is', 'or', 'order', 'limit', 'range']) {
      builder[name] = filter(name)
    }

    return builder
  }

  const client = {
    from: vi.fn(from),
    rpc: vi.fn(async (name: string, args?: unknown) => {
      rpcCalls.push({ name, args })
      return resolve(`rpc.${name}`, { table: 'rpc', op: 'select', filters: [] })
    }),
    auth: {
      getUser: vi.fn(async () => ({ data: { user }, error: null })),
    },
  }

  return Object.assign(client, { calls, rpcCalls })
}

export function callsFor(client: { calls: Call[] }, table: string, op: Op) {
  return client.calls.filter((c) => c.table === table && c.op === op)
}
