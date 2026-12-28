# DUONEAR — Batch 1 extended testing

Additive files only. Extract to project root D:\duonear, not into src. Do not overwrite existing tests. No dependencies or config changes required.

Run from project root:

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test:unit`
4. With Docker and local Supabase running: `npm run test:integration -- src/tests/integration/relationship.test.ts`
5. `npm run test:all`
6. `npm run test:coverage`

No production connection, remote migrations, or DB reset needed. Integration fixtures use the existing local-only helper; mock unit tests do not make external calls. The ZIP is source-reviewed but not executed in this environment (dependencies and local Supabase unavailable).

The original lib/utils.ts is empty; intentionally no tests for it. These tests do not prove comprehensive security. In particular, review the relationship_members INSERT policy and direct membership writes before declaring relationship authorization complete. The test suite checks the RPC paths and selected read/update RLS paths, not all possible writes.
