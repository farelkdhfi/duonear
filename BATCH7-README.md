# Batch 7 — Playwright browser smoke tests

Extract into the repository root. No existing source files are replaced. Stop any running Next.js dev server first (Ctrl+C in its own terminal); keep Docker and local Supabase running.

```powershell
npm install -D @playwright/test
npm pkg set "scripts.test:e2e=node scripts/run-e2e.mjs"
npx playwright install chromium
npm run test:e2e
```

The runner reads local Supabase configuration without printing keys and starts an isolated Next dev server at 127.0.0.1:3107. It rejects non-local Supabase URLs, does not reset the database, and creates/cleans up only synthetic test accounts and their relationships. Use only a disposable local database. Do not run concurrently with other tests or a Next dev server. Browser HTTP requests outside the two local origins are blocked; external integrations are not tested. No traces or screenshots are retained by default. The HTML report is local and ignored by existing Git configuration.

12 Chromium tests: authentication/validation/redirect (6), relationship and navigation (3), locale and mobile smoke (3). Registration is validation only; no email verification flow. Pairing uses two independent browser contexts and a fixture lookup for the invite code. Feature navigation is smoke coverage, not CRUD. Live realtime, payments, actual signup/logout, language-switch interaction and cross-browser testing are not covered in this first package. Tests have been statically aligned with the uploaded project snapshot, not executed here.

After targeted tests pass, run `npm run test:all`, `npm run typecheck`, `npm run lint`, `npm run build`. Review results before commit/push/PR/merge. Existing GitHub CI is unchanged.
