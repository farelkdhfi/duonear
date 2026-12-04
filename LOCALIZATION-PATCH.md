# DUONEAR localization follow-up

Apply over checkpoint c08fe7a (the AI Assistant localization patch). This archive contains only changed files, not the full repository. It preserves the AI Assistant namespace and its source files.

## Scope
- Bilingual UI for Draw & Guess, subscription and checkout, countdown and share cards, all six Wrapped templates, screen-time customization, selected global UI and AI Debate indicators.
- Locale-aware number/date/currency and milestone display in the touched components. IDR prices remain unchanged.
- New AI Debate requests carry the chosen locale; older clients retain transcript-language behavior. Existing messages and user content are not translated. Shared verdict language follows the initiating request; it is not independently translated for each partner.
- Targeted regression tests with a real NextIntlClientProvider. No changes to dependencies or database migrations.

## Verification required
Run `npm run test:all`, `npm run typecheck`, `npm run lint -- --quiet`, `npm run test:e2e`, `npm run build`, and `git diff --check`. Verify both locales visually, including share card exports and payment errors. This patch was statically checked only; runtime tests and Edge Function execution require the local environment. Review and verify authorization, membership boundaries, quotas, provider fallback and JSON responses for both AI Edge Functions before deploying. Do not deploy production Edge Functions until these checks pass. Database content (including question banks and game words), branded template names, third-party payment pages and existing messages are outside this translation patch. This is not a guarantee of complete localization across every possible state.
