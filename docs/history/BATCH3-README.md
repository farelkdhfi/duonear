# Batch 3 — Interactive Features

Additive tests only; no dependencies or production changes. Baseline: 701 tests. Existing Q&A and Draw & Guess database suites remain unchanged. Run typecheck, lint, unit tests, targeted integration, test:all and coverage using local Supabase only.

## Follow-up findings (not fixed here)
- Activities RPC applies LIMIT after jsonb_agg, so the page size may not be enforced. Add a failing database regression and fix separately.
- Countdown mutation hooks invalidate list/detail but not active-count cache. Review and add regression before changing application behavior.
- Realtime publication parity and actual subscription tests are deferred to the realtime stage.

The archive is statically syntax-checked, not executed against installed project dependencies or database.
