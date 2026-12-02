# Batch 4 — AI Assistant & Debates

Six new test files. No application changes or dependencies. Run typecheck, lint, targeted unit tests, local integration, full suite, coverage. Never use production credentials. AI calls are mocked; real Edge Function behavior is not tested.

Follow-up source review (not verified by regression tests): AI conversation INSERT policy only checks user_id, not relationship membership; debate INSERT policy checks membership but not created_by; useAutoFinalVerdict invalidates a list using debateId rather than relationshipId. Investigate separately before changing production. AI conversation list cache invalidation after creating a conversation also needs review. Realtime automatic verdict behavior and UI remain outside this batch.
