# DUONEAR — Batch 2: Core relationship features

22 unit test files and one database integration test file. Additive only; no production source, migrations, seed, existing tests, helper, or dependency changes. Based on the phase-2 source snapshot and the Batch 1 helper with `gcTime: Infinity`.

## Verify (PowerShell, from D:\duonear)

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test:unit`
4. `npm run test:integration -- src/tests/integration/core-features.test.ts`
5. `npm run test:all`
6. `npm run test:coverage`
7. `git status --short`

Integration testing uses the existing localhost-only test runner. Fixtures create two disposable couples and clean them up through the existing helper. Never use production credentials, `db push`, or `db reset --linked`.

## Scope

- Goals: validation, error mapping, CRUD API, checklist API, primary list query and create mutation.
- Savings: amount/note validation, error mapping, profile normalization, grouping, API and primary query/create mutation.
- Check-ins: mood/score/text validation, error mapping, API and edit-count RPC, primary query/create mutation.
- Planner: schema and time ordering, API payload including all-day normalization, query/create mutation.
- Notes: schema, error mapping, CRUD, checklist, pin/favorite, color palette, query/create mutation.
- Real database: two-couple isolation for seven tables, shared checklist and note edits, saving ownership and amount constraints, check-in ownership/history/score constraints, planner time constraint, and notes RPC isolation.

## Findings not fixed in this test-only batch

- Planner schema uses `endTime >= startTime` but SQL requires `end_time > start_time`. Decide intended behavior and align in a separate fix.
- The existing `relationship_members` INSERT policy checks the caller's user ID but does not enforce invite-code authorization. The member-limit trigger alone is insufficient for a relationship with one member. Prioritize a dedicated local security regression and fix; not covered by this batch.
- UI components, realtime, remaining query mutations, and enforcement of subscription limits are not fully covered here.
- Mock helper records request payloads and filters but does not record the second argument of `upsert`; this batch does not claim to verify the onConflict option itself.

Source comparison and TypeScript syntax parsing were performed; dependency-aware type checking, ESLint, Vitest, and Supabase execution must be run in the real project before merging. Do not weaken assertions to hide failures.
