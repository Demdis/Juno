# Independent UI runtime verification — round 4

2026-10-18, authorized sole saved CLI/auth/browser owner, normal **5184** application. **PARTIAL PASS — not ready to close all three regressions.** The retirement HTTP and displayed moderation-label defects are fixed. Accessible pending status and ordinary Save focus return work, but successful completion still steals deliberately moved external focus.

## Scope, source review, and safety

Read AGENTS, development, logging, browser-automation skill, round 3, settings-pending-review, settings-accessible-pending, retired-native-post-fix and moderation-reason-localization. Independently inspected the actual three production files, HEAD-relative diffs, focused retirement/SSR tests, moderation controls and relevant real editor/Kit behavior. HEAD-relative settings/moderation diffs include pre-existing work; not all those changes belong to the three fixes. Preserved reviewed diff and current source hashes in evidence.

All CLI invocations bypassed package-manager bootstrap:

```sh
PATH="/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin:$PWD/node_modules/.bin:$PATH" \
JUNO_URL=http://localhost:5184 \
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --import tsx scripts/dev-cli.ts …
```

Inspected CLI dispatch: it invokes installed `agent-browser`, not pnpm. Used the CLI-returned CDP endpoint to attach Playwright to that same scoped authenticated context. No manual auth-file/cookie/token reads, copies, changes, or output. No package manager, install, root dependency metadata repair, build, E2E, app/source/generated-file edit, SQL/DB query, grant, migration, seed, worker/provider action or commit. No 5173/5183/other-worktree access. No claim about historical node_modules integrity.

Only ordinary settings writes on the existing app-owned round-3 scratch conversation were made. Original title/description remained/restored exactly; no durable cover upload was performed. Existing rejected opinion was read only. No moderation/history/vote/enum writes. This report and ignored `.dev/verification-2026-10-18-round4/` helpers/evidence are this task's outputs.

## Results

| Gate | Actual result |
| --- | --- |
| Retired authorized GET | **PASS**, English and Slovak: HTTP 303, Location `/o/demdis/admin/settings`, redirects disabled. |
| Four retired native named POSTs | **PASS**, each locale: HTTP **410**, **no Location**, actual localized retirement description in HTML. Not direct-action test calls. |
| Unauthenticated retirement probes | **PASS sampled**: independent empty request context, GET and all four native POSTs redirect to sign-in, not retirement/configuration mutation. No forbidden-identity HTTP probe was run. |
| Settings pending AX / control lock | **PASS**, English and Slovak: actual held enhanced POST, real Chromium CDP tree exposes localized Saving StaticText and named polite/atomic region outside inert form; all form controls locked. |
| Ordinary keyboard Save focus | **PASS**, both locales: focus Save, press Enter; after real backend success and injected network failure, activeElement returns to the same submit button. |
| Deliberately moved outside focus | **FAIL on success**, both locales: focus user-menu button while POST held; completion focuses Save instead. Independent trace confirms Kit resets focus to BODY and page finally restores old Save. **PASS on injected failure** in dedicated English trace: outside focus remains outside. |
| Unmounted page | **PASS sampled**, both locales: navigate to Account while POST held; final page remains Account, activeElement BODY, no old settings target is focused. Not exhaustive navigation-race coverage. |
| Duplicate / canonical / retry | **PASS sampled**, both locales: held POST plus disabled button click and requestSubmit remains one intercepted POST; normalization reconciles description, subsequent saves/reload retain original canonical values; removing fault interception and manual retry succeeds. |
| Selected-file failure retention | **PASS**, English supplemental probe: same native file input, `round4-failure-only.png`, upload intent retained after rejected request; Save focus restored. Reload deliberately discards unsubmitted local file. No cover replacement or claim of new file-upload retry acceptance. |
| Native no-JS | **PASS**, English supplemental probe: JS-disabled authenticated sibling, enabled Save, real native POST 200, inline `Settings saved.`, unchanged original description persists after reload. Scripting restored and sibling closed in finally. Text-only, not native upload or new Slovak no-JS acceptance. |
| Moderation reason / authored comment | **PASS**, English and Slovak on exact same rejected record: `Other` / **`Iný`**, not raw platform `OTHER`; exact authored comment and opinion retained. Literal authored `OTHER` is source/SSR-fixture reviewed, not newly written to a live denial record. |
| Fresh SSR 500 forensic gate | **No new server 500 observed** in bounded CLI query. Prior round-3 null.function errors remain unresolved; no root-cause claim from successful requests. |

## 1. Retirement: actual native HTTP, not unit-test inference

Used authenticated Playwright request context from the owned CLI browser, `Accept: text/html`, same-origin Origin, form POST and `maxRedirects: 0`. For **each of en/sk**:

- GET `/o/demdis/admin/settings/embeds`: 303 → `/o/demdis/admin/settings`.
- `?/updatePolicy`, `?/createHost`, `?/updateHost`, `?/setHostStatus`: **410**, Location absent.
- Each response includes the exact corresponding existing `conversation_admin_distribution_retired_description` catalog string. No enhanced JSON headers were used.

Response headers do **not** expose `x-request-id` (recorded null, not invented). Corresponding complete server request IDs/method/path/status/timestamps are retained in `retired-request-ids.json` and `final-server.jsonl`; no cookie headers were captured. These native responses now establish that the redirecting leaf load does not override the action error.

A completely separate unauthenticated request context, with no imported browser state, returned 303 sign-in redirects for GET/all four POSTs. Its context was disposed. A faithful already-authenticated forbidden actor was not available without switching saved ownership or creating grants; **403 native HTTP remains untested here**. Source review verifies each named action calls `retired`, which independently creates request-bound context, resolves trusted organization from slug and requires organization:update before throwing 410. GET independently calls the same narrow helper. No parent-layout authorization assumption, body read, configuration repository access, or mutation path remains. This structural no-mutation proof plus real responses is not relabeled as a DB ledger inspection.

## 2. Settings: real AX improvement, remaining integration focus defect

Let **R** = `/o/demdis/admin/conversations/ui-runtime-round3-2026-10-18`.

Held only R`/settings` POST **before actual forwarding**, through browser route interception. Released success requests to the real backend; failure requests were explicitly browser-local `abort('failed')`, not induced storage/DB outages. Captured screenshots, activeElement, control state and filtered `Accessibility.getFullAXTree` nodes in each locale.

During pending:

- English `Saving…`; Slovak `Ukladá sa…`.
- Explicit submit disabled/busy, fieldset inert, zero sampled form controls outside disabled/inert locking.
- Saving text appears as unignored Chromium StaticText (and InlineTextBox); the named Conversation settings region is exposed with AX live=polite and atomic=true, outside the inert form.
- Focus falls to BODY during locking, as expected; Save keyboard focus returns after success/error unlock.
- Disabled button click and programmatic requestSubmit do not cause a second held POST. One POST per case.

This is actual Chrome AX exposure, **not screen-reader speech certification**. Unrelated notification regions are included in the filtered evidence but are not mistaken for the named settings live region.

### Remaining failure: external focus after success

Reproduction, independently observed in **both English and Slovak**:

1. Focus actual Save and press Enter.
2. Hold only its outgoing POST.
3. Focus the external `Michal Horský …` account-menu button, without opening it.
4. Release the real POST and wait for unlocked completion.
5. Active element is **Save changes / Uložiť zmeny**, not the external button.

`outside-focus-trace.json` records actual browser-local focus-call stacks. On success, installed Kit's `applyAction` → `reset_focus` focuses BODY during `update({ reset: false })`; then the settings page finally calls previous Save `.focus()`. The finally guard checks only *current* BODY after Kit has erased the deliberate external focus, so the intended no-steal condition is not upheld in a real enhanced save. The focused component test's mocked update does not execute this Kit focus reset. `reset: false` preserves form values; it is not evidence of preserved focus.

The dedicated English failure trace leaves external focus unchanged because the error branch bypasses update. Trace arrays are cumulative; the failure entry includes previous success calls and adds no new focus call. No app fix attempted. **This gate must remain FAIL until production sequencing preserves deliberate outside focus through real Kit update and a fresh runtime retest passes.**

### Earlier keyboard probe clarified, not hidden

Initial script submitted by pressing Enter in the title input and expected title focus to return. Actual focus was the `Voting header` ProseMirror editor. `focus-trace.json` shows Enter implicitly activates an editor toolbar HTML button, invoking editor `run()`/focus **before** the form submit hook; the hook therefore captures editor focus, not title. This is a real keyboard integration qualification, not proof that the new finally restored the wrong captured element. The main acceptance was rerun using explicitly focused Save + Enter, with direct `activeElement === submit` evidence. No claim is made that generic Enter from every settings input is now correct. No editor source was changed.

Initial hydration clicks/locale-menu attempts timed out before the menu appeared; retained as failed attempts, not app acceptance failures or additional passes. Final helpers retry only meaningful menu readiness; no server-error polling or assertions weakened. An intermediate diagnostic computed false focusRestored from a 500-character outerHTML prefix that omitted `type=submit`; final evidence uses actual DOM element identity, not this truncation.

### Canonical values and preservation

Original and final:

- Title: `UI runtime round3 2026-10-18`
- Description: `Round3 final no-JavaScript verified native POST`

Success submitted surrounding whitespace on the description, then verified actual canonical normalization, enabled recovery, next save and reload. Other sampled settings were not changed. Cover remained unchanged: the selected small generated file existed only in a locally aborted request, and was discarded by reload before any backend upload. Actual retry after network rejection succeeded for text-only settings. Earlier round-3 upload-consumption/upload-retry evidence remains earlier evidence, not a newly repeated claim. Native no-JS supplement performed an unchanged-value save and persisted reload, preserving the fixture.

## 3. Moderation: same stored denial, localized code only

Read the same exact record:

R`/statements/4d89c3fc-390a-4beb-a99e-1b55856f8716`.

Both locales preserve **exactly**:

- Opinion: `Round3 authored opinion must stay English.`
- Authored rejection comment: `Round3 authored custom denial reason stays English.`

Detail now displays `Other` (en) / `Iný` (sk), with no raw platform-code `OTHER` dd entry. Actual screenshots and all detail dd strings are retained. Record stays rejected, with same reviewer/time; no new moderation action was invoked.

Actual diff uses a typed exhaustive mapping of known stored codes through the existing overview/preset moderation message IDs and removes uppercase presentation. Authored comment rendering remains separate and unchanged. Unknown legacy codes remain verbatim escaped text. Existing SSR fixture explicitly verifies authored literal `OTHER` separately in en/sk; reviewed it independently, **did not run or claim a new SSR suite pass**, and did not rewrite a live comment to manufacture that case. Canonical detail/list-control message consistency is source-reviewed through shared existing IDs; this scratch rejected-row list does not supply an independently displayed reason selector to certify every list state. No new app copy/catalog/generated file was added. No history/vote/enum change.

## Logs / forensic limits

Final read-only CLI log capture: since **2026-10-18T14:12:00Z**, limit **10000**, **222 server events**, **0 server status >=500**, **888 runtime events**, **0 matching client warn/error events**. Counts are bounded to returned CLI data, not all-time absence. Full structured server and contemporaneous runtime/Vite output are retained before any summarization. Runtime warnings include `derived_inert` and `ownership_invalid_binding`; not silently treated as a clean runtime or explained away by concurrent CPU activity.

No next naturally occurring server 500 appeared, so there is no new null.function request/stack to report. The three prior round-3 errors, their unreliable +layout mappings and unresolved root cause remain open. No deliberately caused/polled errors, retry-pass-as-root-cause assertion, or fabricated forensic IDs.

## Evidence and closure

Ignored evidence root: **`.dev/verification-2026-10-18-round4/`**.

- `explicit-save-results.json`: final en/sk native HTTP, exact catalog-copy checks, moderation strings, AX nodes, held request counts, activeElement identity, outside-focus failure and final original values/English restoration.
- `{en,sk}-{success,failure,outside,unmounted}-pending.png`, completed-state screenshots where mounted, moderation screenshots.
- `outside-focus-trace.json`, `outside-{success,failure}-completed.png`: real Kit reset/current finally behavior.
- `focus-trace.json`, `en-success-focus-wrong.png`: earlier title-Enter/editor sequence; not confused with explicit Save acceptance.
- `supplement.json`, `file-failure-preserved.png`, `nojs.png`: unauth native HTTP, same-file failure retention and English native no-JS.
- `final-server.jsonl`, `final-runtime.jsonl`, `final-client-errors.jsonl`, `retired-request-ids.json`, `log-summary.json`.
- `reviewed-app.diff`, `source-hashes.json`; failed/intermediate helper outputs retained.

Final runtime helper verified **English** on Account and unchanged fixture values. Final live CLI auth status verified original owner **themis_user_1**; no identity change/revocation occurred. Final CLI browser close returned **Browser closed**. Sibling no-JS page closed and scripting restored. **Sole 5184 saved CLI/auth/browser ownership is now RELEASED.** No unrelated private E2E resources were touched.

Remaining gate requiring source-owner action: **successful enhanced saves must not steal deliberate external focus**. Also retain the separate generic Enter/editor qualification and previously unresolved SSR failures. Forbidden-actor HTTP, literal-authored-OTHER live fixture, native upload and six-locale screen-reader behavior are not newly certified by this bounded pass. No claim of a new full-suite/build/E2E pass.
