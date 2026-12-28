# Batch 6 — Components & Realtime
Additive only: 9 new test files, 48 expected tests (30 realtime + 18 UI). No production source, config, dependency or database changes.
Based on the uploaded source ZIP and the reported merged checkpoint d1ddecc. Not executed in the Windows project. Mocked realtime tests validate registration, invalidation, callbacks and cleanup, not actual websocket delivery, authorization or reconnect behavior. UI tests use jsdom; not visual/browser E2E tests. Existing Batch 5 backlog is unchanged.
Run from D:\duonear on test/components-and-realtime-coverage:
- npm run test:unit -- use-checkin-realtime.test use-planner-realtime.test use-savings-realtime.test use-qna-realtime.test use-draw-realtime.test chat-input.test pending-message.test modal.test empty-goals.test
- npm run typecheck
- npm run lint
- npm run test:all
- npm run test:coverage
- npm run build
- git diff --check
Review and commit, push, PR to main, wait for CI, merge and sync main before the next batch.
