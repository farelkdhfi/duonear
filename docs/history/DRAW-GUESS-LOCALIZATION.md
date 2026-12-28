# Draw & Guess bilingual patch

- 500 exported active production words translated; 10 additional local seed-only words are translated too. Confirm the actual production count before deployment because the export contains exactly 500 rows.
- Existing word IDs, rounds, scores, difficulty and active flags are unchanged. Exact original text is used for the update; no production UUID-to-answer mapping is committed. Nonblank existing translations are preserved.
- Three new locale-aware read RPCs are backward compatible with old clients. Original guess RPC accepts either canonical language, with existing normalization and row-lock scoring. No fuzzy matching or synonym support is added. Some cultural foods use descriptive translations; original Indonesian terms are also accepted.
- English falls back to the original word when a translation is unavailable. Each player's own locale determines choices, answer display, and clue. Switching locale may expose an additional masked clue in the other language, not the full answer.
- Raw round SELECT grants exclude word_id and choice_word_ids. The frontend only subscribes to round changes for invalidation and uses safe metadata; live Realtime behavior MUST be checked after this change. No secrets in the translation patch's frontend bundle.
- Existing seed.sql now inserts English words for clean local resets. Migration also backfills existing seeded words by exact text. Do not run seed.sql on production.

## Validation

Run local migration, Draw & Guess unit and integration tests, full TypeScript/lint/build. Test two live clients using different languages, both drawing roles, timer/clue updates, score, changing locale, and Realtime round transitions. Existing Indonesian tests should continue passing. New tests: 3 API, 2 locale cache, 5 integration. No tests were executed against a live database in the patch generation environment.

Deploy database migration before merging the frontend. Verify every production active word has a nonempty translation. No Edge Function deploy required. Do not update README test totals until tests actually pass.
