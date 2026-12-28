# Batch 5 — Subscription & Personalization

Additive tests only. Run typecheck, targeted unit and integration, lint, full regression, coverage. No live payments or production database. Integration uses local-only helper.

Scope: payment HTTP client, subscription/screen-time/share-template/wrapped API and query hooks, wrapped registry, database relationship isolation and screen-time validation. No UI or realtime hooks in this batch.

Follow-up audit (not confirmed by this suite): initial schema has no activate_plan_manual definition despite client RPC reference; verify whether stale/dead API. Personalization INSERT/UPDATE policies in initial schema enforce membership but not plan entitlement; verify server-side restrictions and intended feature rules before adding regression tests. Screen-time limits per request do not enforce heartbeat frequency. No migration included.

Generated against previous source archive; not executed in Windows project. Mock RPC success for manual activation describes client contract, not permission or actual RPC existence.
