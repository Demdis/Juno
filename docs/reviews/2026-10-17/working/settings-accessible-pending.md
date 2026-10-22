# Settings accessible pending / lost-focus fix

## Scope and actual changes

Changed only these application/test files, plus this requested report:

- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/+page.svelte`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/settings-repeat-save.svelte.spec.ts`

Read AGENTS, development/frontend conventions, translation skill and i18n guidance, settings-pending-review and ui-runtime-verification-round3. The implementation addresses the **observed Chromium AX omission and BODY focus loss**, not merely DOM busy attributes.

### Incremental production diff

- SubmitFunction now accepts Kit's `formElement`; synchronously captures its focused HTMLElement **before setting `saving`**. Kit's FormData-first sequencing and synchronous duplicate-cancel guard are unchanged.
- Adds an always-mounted, visually hidden, named live region **outside the form/inert fieldset**, with explicit `aria-live="polite"`, `aria-atomic="true"`, and `role="region"`. Its only pending content is the existing localized Saving message; idle content is empty. Context name reuses the existing Conversation settings message. The inert pending button remains visually unchanged but does not provide a second exposed AX announcement.
- Finally sets saving false, awaits Svelte tick, then restores the captured target only if the original form remains connected and active focus is BODY/null. Does not override a deliberate external focus move. Connected original targets must still belong to the original form.
- If confirmed upload consumption remounted the focused uploader, disconnected uploader focus falls back to that form's existing submit button. No fallback for arbitrary missing controls, missing original focus, or unmounted forms.
- Existing alerts, success toast and native `<noscript>` success status remain unchanged. No new confirmation status or visible competing success text. No `$effect`, new data access, messages, server changes or protocol changes.

Canonical apply, update/reset:false behavior, error-before-update handling, upload/remount intent consumption, normalization, failure retention, manual retries and native multipart form are otherwise untouched.

**Diff qualification:** `+page.svelte` was already modified substantially and the test file already untracked before this task. HEAD-relative page statistics (525 insertions / 380 deletions) include that pre-existing work and are **not** this task's incremental change size. No unrelated page changes were reverted or claimed as authored here.

## Real Chromium component evidence

Final isolated run: **1 file passed; 20 tests passed; 0 failed**, Vitest **4.1.10**, **5.64 s** total, 562 ms test bodies. No retries or weakened original expectations.

The original **8 tests and their assertions remain**. Added **12 cases**:

1. Six configured locales (`en`, `cs`, `sk`, `pl`, `hu`, `uk`): actual Chromium **CDP `Accessibility.getFullAXTree`**, explicitly selecting the test iframe. During pending there is exactly one unignored StaticText node with the localized Saving string, plus the named live node with **polite** and **atomic=true** AX properties. Also verifies region is outside inert ancestors, remains the same mounted element, and clears on completion. This is not Playwright's DOM-derived ariaSnapshot.
2. Actual browser activeElement becomes BODY during the inert lock and returns to the originally focused input after **success**, **validation failure**, and **500 error result** (three cases).
3. Confirmed upload remount disconnects focused file input; focus falls back to existing Save button.
4. User moves focus to an external button during pending; callback leaves it there.
5. Navigation/unmount during pending; no focus call on the disconnected original target and no attempt to refocus the old page.

Mocks retain faithful sequencing: capture actual DOM FormData before invoking SubmitFunction with the actual formElement, then await pending DOM flush, then invoke the result callback/update. Existing tests continue covering duplicate cancellation, normalized repeated saves, canonical editor/language/switch/button reconciliation, uploader identity/intent preservation, network-style error-result/manual retry, failed canonical refresh, redirect release and validation feedback. `$app/forms` and toast remain mocked; these tests do not execute an actual network POST.

## Safety / execution

Used an owned temporary source/catalog/config copy and symlink to already installed dependencies. An allowlisted child environment, private temporary `.dev.vars`, and temporary Wrangler Hyperdrive bindings all explicitly use unreachable `127.0.0.1:1/settings_accessible_unreachable` database URLs. Node adapter. No shared browser/auth/CLI, live application, DB, migrations, dependency install/download, package metadata repair, build, E2E/full suite or commit was used.

Invoked installed Vitest directly with Node (`node .../node_modules/vitest/vitest.mjs run --project client --maxWorkers 1 --no-file-parallelism <settings test path>`), **not pnpm**. Temporary runner `/tmp/juno-settings-accessible-check.py`; captured output `/tmp/juno-settings-accessible-check.log`. Final workspace is recorded at the top of that log. Earlier intermediate run also passed (15 cases), before expanding AX checks to all six locales; final count is 20, not cumulative.

Startup emitted the same two Vite SSR telemetry **`wrapDynamicImport` undefined** diagnostics seen in the independent initial review. All requested Chromium tests completed successfully despite those diagnostics. They are not silently omitted or represented as a clean app-runtime result.

Other focused checks: installed ESLint on both owned files **PASS**; installed Prettier check on both **PASS**; scoped `git diff --check` **PASS**. No pnpm checks were invoked.

## Localization audit and remaining gate

Audited the incremental visible/accessibility copy using the translate skill. **No new messages or catalog/config changes.** Both reused IDs exist in all six configured locale catalogs; pending AX tests exercised all six existing translations. No authored conversation content moved into platform messages. No hardcoded production copy was added. Full i18n compile/check/test workflow was not run because this task explicitly forbids pnpm/full checks and shared runtime use.

**Not claimed:** real screen-reader speech output, actual enhanced backend POST/fault retry, new native no-JS acceptance, or production-shaped application acceptance after this patch. The component tests prove Chromium AX exposure and imperative browser focus behavior in the mounted settings component. Independent agent 47 must rerun the actual runtime paths after all owners' fixes, including English/Slovak pending AX and automatic focus return, actual failed POST/manual retry and no-JS behavior. Previous round-3 functional evidence predates this patch and is not relabeled as new acceptance.

## Typecheck follow-up — appendChild only

Replaced the test's `document.body.append(outside)` with standard typed DOM `document.body.appendChild(outside)`. This resolves the introduced diagnostic caused by the ambient Cloudflare HTMLRewriter `append` signature. No casts, suppressions, global type changes or weakened focus assertions. Production settings page was not edited during this follow-up.

Reverified using existing direct Node CLIs, without pnpm/install:

- Focused isolated Chromium suite: **20 passed / 0 failed**, 5.70 s (573 ms test bodies). Same unreachable DB isolation and documented startup telemetry diagnostics.
- Scoped test-file ESLint and Prettier: **PASS**.
- Direct `node node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json`: **no diagnostics in either owned settings file**. Global exit remains **1**, with **1 error / 4 warnings in 4 other files** at the time sampled. The remaining error is the concurrently owned `statements/[statementId]/moderation-reason.ssr.spec.ts:22` fixture cast; this is not a globally clean check. Log: `/tmp/juno-settings-appendchild-svelte-check.log`. Chromium log: `/tmp/juno-settings-appendchild-tests.log`.

No shared browser/CLI, DB, build, E2E or commit. Scope released for independent 47's actual native/runtime pass.
