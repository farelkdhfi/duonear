# AI backend hardening

Apply on top of localization commit `82f531f`.

- AI Debate authenticates the caller and verifies relationship membership before loading the transcript or invoking a provider. Missing and unauthorized debates both return 404.
- AI Assistant reserves a daily per-user quota and inserts the user message in one database transaction via a service-role-only RPC. Active Plus: 5; active Pro: 20; valid paid trials follow their plan; expired/free: denied. The daily boundary is UTC, matching the existing database default. Usage survives conversation deletion. Provider failure after reservation still consumes a message, as the user message has been saved.
- The migration backfills today's existing usage; coordinate the database migration and function deployments to minimize old/new version overlap. New function requires the migration. The usage table retains daily counts until account deletion (no message content). A retention policy is not included.
- Removed logging of raw provider responses and tool results in the Assistant; sanitized provider error bodies and public catch responses. The most recent 20 history messages are now read in chronological order for the prompt.
- Debate AI request frequency/parallel-provider limits remain separate work; existing debate-message trigger only counts user messages. This is not a complete security audit. Membership is checked at request time; long-running requests are not cancelled on subsequent membership changes.

## Local checks

1. Stop the existing `functions serve` process and Next.js if running. Keep Docker/Supabase local running.
2. `npx supabase migration up --local` (do NOT reset the database).
3. `npm run test:integration -- src/tests/integration/ai-quota.test.ts`
4. `npm run typecheck` and `npm run lint -- --quiet`.
5. In a separate terminal: `npx supabase functions serve` (keep normal JWT verification; do not use production secrets for negative tests).
6. In the first terminal, set `$env:DUONEAR_TEST_EDGE = '1'`, run `npm run test:integration -- src/tests/integration/ai-edge-authorization.test.ts`, then `Remove-Item Env:DUONEAR_TEST_EDGE`.
7. These negative/empty-room tests do not need AI provider keys. Real success-path testing with local test accounts and test provider credentials, in both languages, is still required before production deployment.

README reports the last verified 1,204 tests, not the new unexecuted tests. No production changes were applied.
