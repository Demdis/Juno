# Bounded moderation-detail reason localization

## Change and ownership

- Owned production surface only: canonical `admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`.
- Known stored rejection types now resolve through a typed exhaustive map to the **existing** `conversation_admin_moderation_reason_*` / `conversation_admin_moderation_other` messages used by overview moderation controls. Removed uppercase styling from the reason value so Slovak `other` renders `Iný`, not the CSS-uppercased stored code `OTHER`.
- No message/catalog changes: existing admin-moderation keys and placeholders match across en, cs, sk, pl, hu and uk. These labels are platform chrome; authored statement bodies and rejection comments remain untouched, including a literal `OTHER` comment.
- Unknown legacy codes retain their original escaped text, matching existing rejection/AI-reason label fallback conventions. No enum normalization or invented fallback classification.
- Existing unrelated changes already present in this page were preserved. No moderation controls, required custom reason, transitions, DB/schema, history or votes changed.

## Focused verification

- Added colocated `moderation-reason.ssr.spec.ts`: real page SSR with faithful rejected/read-only props, remote command mocked, no database. All 11 known codes checked against existing catalogs in every configured locale; English/Slovak literal authored `OTHER`; escaped unknown-code fallback; six-locale full domain key/placeholder parity.
- Direct installed Node/Vitest with `JUNO_ADAPTER=node`: **10 tests passed**. Initial test-harness attempt using `setLocale` returned English during SSR; corrected to the existing server-test convention `overwriteGetLocale`, restoring it after each test. This was test locale setup, not a production fallback change.
- Focused ESLint passed; focused Prettier and diff whitespace checks passed after formatting.
- No pnpm/install/network commands, app browser/auth/DB/worker/schema operations or commits. No full-suite rerun or new full-suite pass claimed. Independent runtime owner must recheck the same existing denied record in Slovak after the coordinated fixes; this patch does not claim live-record verification.

## Typed-fixture verification follow-up

Test-only follow-up ownership: `moderation-reason.ssr.spec.ts`; no page/component/exported-type or retired-route implementation changes.

- Replaced the partial `as PageData` assertion with **`satisfies PageData`**. Populated organization, membership, current-user, navigation and permissions from the existing parent-load contracts; completed the serialized conversation and statement fields, including valid conversation/statement statuses and moderator metadata. No unsafe double cast, suppression, imported spec body or weakened assertion was added.
- All existing **10 SSR tests passed again**, unchanged: all 11 known rejection codes in all six locales, authored `OTHER` in English/Slovak, escaped unknown legacy code/comment, authored opinion preservation and catalog parity remain covered.
- Used only installed Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node` with direct package CLIs. Focused command: `node node_modules/vitest/vitest.mjs run --project server 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/moderation-reason.ssr.spec.ts'`, with `JUNO_ADAPTER=node`, explicitly unreachable test DB/auth/analysis URLs, empty Sentry DSN and no Sentry token. No pnpm, installs, browser, DB, build, E2E or commit operations.
- Focused ESLint, Prettier check and whitespace check **passed**.
- Fresh global `node node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json` after both fixture and concurrent settings-test corrections: **exit 0, 0 errors and 4 baseline warnings in 3 files**. Neither the moderation fixture diagnostic nor the other owner's settings `appendChild` diagnostic remains. Log: `.dev/retired-native-post-fix/moderation-fixture-svelte-check.log`.
- Remaining warnings: account settings `:12` captures initial `form` and `data` (two); participant voting page `:65` non-reactive `butterflyFlight`; new-statement page `:20` captures initial `form`. No additional error is being deferred.
- Ownership released. The earlier full-unit **176 files / 1041 tests** pass predates the three runtime fixes and is **not current all-changes proof**. This follow-up establishes only the focused SSR, lint/format and fresh global Svelte/type-check results above; independent runtime verification remains open.
