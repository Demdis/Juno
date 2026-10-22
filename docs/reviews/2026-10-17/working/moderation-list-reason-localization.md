# Moderation list reason localization — source released

## Bounded change

- Confirmed list defect: the rejection-comment prefix interpolated the raw stored `statement.rejectionType`.
- Extracted the detail page's existing exhaustive, typed 11-code map into `src/lib/statement-moderation.ts`, which already owns translated moderation presentation. Exported `statementRejectionLabel` is shared by list and detail. Functions are called at render time so locale is not captured at module initialization.
- Existing known-code behavior in detail is identical. Unknown codes still return their exact raw value and both pages use normal escaped Svelte interpolation.
- Authored bodies/comments remain untouched, including literal `OTHER`. No normalization, replacement of authored words, schema enum/localization coupling, effects, queries, server, authorization or permission changes.
- Existing unrelated edits in both pages preserved. Detail SSR spec was not edited: its 10 cases and typed `satisfies PageData` fixture remain intact.

## Added coverage

`statements/moderation-list-reason.ssr.spec.ts` renders the actual list page with complete `satisfies PageData` props, rejected statements, read-only moderation permission, and participant-data read permission (consistent with server disclosure of comments). Only the remote command is mocked; no DB/server/browser is used.

20 list tests cover all 11 codes in all six configured locales; literal authored `OTHER` comments in every locale; unchanged authored body/comment text including escaped angle brackets; escaped unknown-code fallback; translated comment wrapper when the type is absent; and absent comments. Together with the unchanged detail suite: **30 tests / 2 files passed**.

## Localization audit

Read the translate skill and audited this bounded list/detail/helper scope. Reused existing `conversation_admin_moderation_reason_*` and `conversation_admin_moderation_other` messages in en, cs, sk, pl, hu, uk; no new copy, catalogs, generated messages or settings changes. Existing detail coverage continues to verify domain key/placeholder parity. Authored content and unknown legacy codes intentionally remain untranslated. No native-language review claimed.

## Focused checks and coordination

All commands used installed Node 24.22.0 (`/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`) and direct package CLIs; never package-manager wrappers.

- Final SSR run started **17:32:31**, Vitest duration **4.35s**: 30/30 passed (`JUNO_ADAPTER=node`, server project, only the two reason SSR files).
- Focused Svelte/TypeScript check immediately afterward: **0 errors, 0 warnings**, including both typed fixtures. Uses ignored `.dev/moderation-list-check/tsconfig.json` extending the project config, including owned source/tests plus existing Kit ambient declarations. No Kit sync or global type-check run.
- Focused ESLint: passed after final fixture correction.
- Focused Prettier check and scoped `git diff --check`: passed.
- Initial narrow check caught a missing required `form: null` in the new list fixture; corrected without casts/suppressions. Its unrelated `resolve` diagnostics were caused by the temporary check config omitting Kit ambient declarations; adding the existing declarations resolved them without production changes.
- **No global check timing to coordinate: no global check was started.** No full suite, build, actual runtime/browser/auth/SQL/server, shared root5184 interaction, migration, snapshot, E2E script or commit operation. The other owner's new real-PG history spec was not edited or run.

App source ownership is released. This establishes focused SSR/static evidence only; full snapshots and actual-runtime verification remain for the coordinating owner after this artifact.
