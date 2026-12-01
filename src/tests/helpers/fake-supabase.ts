
import { vi } from 'vitest'

type Result = {
  data?: unknown
  error?: unknown
  count?: number | null
}

type Op = 'select' | 'insert' | 'update' | 'delete' | 'upsert'
type Resolver = Result | ((call: Call) => Result)

export type FakeSupabaseConfig = Record<string, Resolver>

export interface Call {
  table: string
  op: Op
  payload?: unknown
  filters: Array<[string, ...unknown[]]>
}

type FilterMethod = (...args: unknown[]) => FakeQueryBuilder

interface FakeQueryBuilder extends PromiseLike<Result> {
  insert: (payload: unknown) => FakeQueryBuilder
  update: (payload: unknown) => FakeQueryBuilder
  upsert: (payload: unknown) => FakeQueryBuilder
  delete: () => FakeQueryBuilder
  select: (...args: unknown[]) => FakeQueryBuilder
  single: () => Promise<Result>
  maybeSingle: () => Promise<Result>
  eq: FilterMethod
  neq: FilterMethod
  in: FilterMethod
  gt: FilterMethod
  gte: FilterMethod
  lt: FilterMethod
  lte: FilterMethod
  not: FilterMethod
  is: FilterMethod
  or: FilterMethod
  order: FilterMethod
  limit: FilterMethod
  range: FilterMethod
}

export function createFakeSupabase(
  config: FakeSupabaseConfig = {},
  user: { id: string; email?: string } | null = null,
) {
  const calls: Call[] = []
  const rpcCalls: Array<{
    name: string
    args: unknown
  }> = []

  function resolve(key: string, call: Call): Result {
    const entry = config[key]
    const result =
      typeof entry === 'function'
        ? entry(call)
        : entry

    return {
      data: null,
      error: null,
      ...(result ?? {}),
    }
  }

  function from(table: string): FakeQueryBuilder {
    const call: Call = {
      table,
      op: 'select',
      filters: [],
    }

    let opLocked = false

    calls.push(call)

    const setOp = (
      op: Op,
      payload?: unknown,
    ): FakeQueryBuilder => {
      call.op = op
      call.payload = payload
      opLocked = true

      return builder
    }

    const filter = (name: string): FilterMethod =>
      (...args: unknown[]) => {
        call.filters.push([name, ...args])

        return builder
      }

    const finish = () =>
      resolve(`${table}.${call.op}`, call)

    const builder: FakeQueryBuilder = {
      insert: (payload) => setOp('insert', payload),
      update: (payload) => setOp('update', payload),
      upsert: (payload) => setOp('upsert', payload),
      delete: () => setOp('delete'),

      select: () => {
        if (!opLocked) {
          call.op = 'select'
        }

        return builder
      },

      single: () => Promise.resolve(finish()),
      maybeSingle: () => Promise.resolve(finish()),

      then: (onFulfilled, onRejected) =>
        Promise.resolve(finish()).then(
          onFulfilled,
          onRejected,
        ),

      eq: filter('eq'),
      neq: filter('neq'),
      in: filter('in'),
      gt: filter('gt'),
      gte: filter('gte'),
      lt: filter('lt'),
      lte: filter('lte'),
      not: filter('not'),
      is: filter('is'),
      or: filter('or'),
      order: filter('order'),
      limit: filter('limit'),
      range: filter('range'),
    }

    return builder
  }

  const client = {
    from: vi.fn(from),

    rpc: vi.fn(async (name: string, args?: unknown) => {
      rpcCalls.push({ name, args })

      return resolve(`rpc.${name}`, {
        table: 'rpc',
        op: 'select',
        filters: [],
      })
    }),

    auth: {
      getUser: vi.fn(async () => ({
        data: { user },
        error: null,
      })),
    },
  }

  return Object.assign(client, {
    calls,
    rpcCalls,
  })
}

export function callsFor(
  client: { calls: Call[] },
  table: string,
  op: Op,
) {
  return client.calls.filter(
    (call) => call.table === table && call.op === op,
  )
}
