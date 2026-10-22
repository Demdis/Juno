# UI runtime verification — round 2

Verification-only browser pass, 2026-10-18 approximately 12:04–12:28 UTC, in `/Users/beowulf/code/demdis/juno`.

## Safety, target, ownership

- Read `AGENTS.md`, `docs/development.md`, browser-automation skill, prior runtime evidence, access-control and conversation-administration docs, and ticket 19.
- All application CLI commands used **`JUNO_URL=http://localhost:5184 ./dev-cli`**. Did not touch 5173/5183.
- No production/source edits, commits, migrations, DB membership/grant writes, fixtures, resets, seeds, imported-role edits, or history deletion. Created records and changed grants exclusively through normal application forms. Wrote this report and ignored verification scripts/artifacts only.
- Browser closed successfully with `... browser close`. **Browser/auth ownership released.** Last saved CLI identity: owner `themis_user_1`. No auth-state files printed or manually edited.
- Coordinator confirmed local migration 0022 was **not applied**; no schema readiness or new report/iframe functionality is claimed. A few existing navigation authorization GET probes are recorded below, not report-functionality acceptance.
- Concurrent HMR repeatedly reset pages/window variables and selected files between commands. Interrupted attempts were not promoted to passes. Atomic browser-local failure probes were used to obtain reliable file-retention observations.

## Summary

| Gate | Result |
| --- | --- |
| Normal CLI auth routing | **Pass:** owner login, live status, saved-state authenticated browser load; no manual-state workaround. |
| 15 pending duplicate prevention | **Pass for duplicate request guard; visual pending defect:** two submit clicks while first fetch is held produced one POST invocation, but Save changes remained enabled and did not change label. |
| 15 network/HTTP-error file preservation and retry | **Pass for injected client failure handling**, followed by successful real backend retries. File count 1/upload intent survives both injected rejection and injected HTTP 500; no success toast. Actual storage/backend outage not induced. |
| 15 no-JS progressive save | **Pass:** actual JS-disabled form POST HTTP 200, saved description visible immediately and after reload. |
| 14 custom denial canonical persistence | **Pass sampled owner and scoped moderator mutations:** custom reason retained through list/detail/reload, original statement and existing vote preserved. Wording inconsistency: Denied in list versus Rejected in detail. Full append-only event-ledger inspection and live participant removal not established. |
| 01/03/19 real scoped observer | **Pass sampled discovery/privacy/denial:** app-created participant with explicit organization acceptance, owner-assigned observer; only assigned conversation discoverable, no organization totals/directory, no card answer identities, unassigned disposable conversation 403. Full valid-payload mutation denial matrix remains open. |
| 19 scoped moderator | **Pass sampled real moderation:** owner changed scoped grant through Access; test identity rejected a pending disposable statement with custom reason. Not a complete permission matrix. |
| 03 ambassador-only | **Pass sampled discovery/navigation isolation:** owner revoked scoped grant; test identity accepted ambassador invitation; only assigned ambassador conversation discoverable, restricted Ambassador destination, no directory/org summary or canonical content/settings/report page grant. |
| 02 invitations | **Partial bounded integration only:** owner-created participant invitation and explicit acceptance worked; new signup created an unverified account. Development login used for subsequent session; actual email verification/delivery and expired-resend not tested. Do not declare 02 complete. |

## Records retained

Use **B** = `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.

- Existing app-created conversation retained, title `UI verification canonical final`; final internal description `Round2 no-JavaScript progressive POST`.
- Existing statement #1 remains Published with its prior vote/history.
- New statement #2: `Round2 disposable denial verification statement preserve history.` ID `ca4f6833-6521-4813-b7aa-62cb1da75fbf`. Owner denied with Other/custom comment: `Round2 custom denial reason: disposable runtime verification, retain original wording and history.` Detail still reports one Agree response after denial (author submission creates that response).
- New statement #3: `Round2 live eligibility disposable statement.` Owner submitted it; conversation-scoped moderator denied with `Round2 live eligibility custom denial by scoped moderator.` Final list: All 3 / Pending 0 / Published 1 / Denied 2.
- Created second draft solely through Create draft UI: `/o/demdis/admin/conversations/round2-unassigned-control-disposable`. Kept unassigned and intact; scoped observer GET rendered 403.
- App-created local identity: `Round2 Scoped Verification`, `round2-scoped-20261017@example.test`, user ID `E4Qpv9b2cfk3BopRDgl8L8nD8wEdyPdZ`. No real external email invited. Account is unverified; no verification bypass DB write performed.
- Owner invited identity as **Participant (no administration access)**; identity clicked **Accept and join organization**. Account initially showed demdis membership with **no Open workspace**.
- Owner Access search → Read-only observer → Set access; later changed to Conversation moderator; later revoked scoped grant. These are app-owned state transitions, not imported-role changes. Final identity has participant organization membership and accepted ambassador assignment only.
- Owner created ambassador invitation links while iterating. Test identity explicitly accepted one. Earlier unaccepted invitation records remain retained; no deletion/revocation was performed for cleanup. No raw links are included in this report or saved evidence files.
- Failure-handling retries uploaded a real browser-generated 2×2 PNG to the disposable conversation; final retry succeeded and consumed upload intent. Existing cover was intentionally replaced only on this disposable record.

## CLI authentication regression

Initial `auth status` reported Not authenticated (not a 404). Then:

```sh
JUNO_URL=http://localhost:5184 ./dev-cli auth login --user-id themis_user_1
JUNO_URL=http://localhost:5184 ./dev-cli auth status
JUNO_URL=http://localhost:5184 ./dev-cli browser open /o/demdis/admin/conversations/ui-verification-2026-10-17-disposable/settings
```

Login and live status both identified owner; authenticated settings page loaded. Later repeated owner/test-account switches used normal CLI login, including previous-session revocation, successfully. This verifies the repaired listener/auth-origin routing for these flows, unlike the prior pass's `/api/auth/sign-out` 404 workaround.

## 15 — pending, failures, retry, no-JS

### Reliable pending/network probe

At B`/settings`, browser-local setup selected a valid generated PNG using a native File/DataTransfer change event. This is test input preparation, not persisted state injection. Wrapped `window.fetch` only for POST to hold a promise; clicked the actual Save changes submit twice, separated by animation frames. Captured in one evaluation to avoid HMR invalidating window variables:

- First click: POST count 1, selected files 1, `coverImageAction=upload`.
- Second click: POST count still **1**.
- Actual submit button: `disabled=false`, text **Save changes** during the held request.
- Reject held request with injected `TypeError`: alert **Could not save settings. Your edits are still here. Please try again.**; selected files **1**, action **upload**, no success toast.
- Restore native fetch; real Save → **Settings saved**; selected files **0**, action **keep**, no alert.

**Defect / exact repro:** hold the first settings POST unresolved and click Save. While pending, the button remains visibly enabled with its ordinary label. A second click does not issue a second POST, so duplicate guard works, but pending presentation is missing. No source fix attempted. Earlier multi-command probes were interrupted by HMR and are not separate evidence of lost file preservation or duplicate submission.

### HTTP error branch

Repeated generated-file selection; replaced only the POST response with a browser-local HTTP 500 SvelteKit error response. Count 1, selected files 1, upload action, same helpful alert, no toast. Restored native fetch and clicked Save again; actual backend success observed, followed by reload. This proves frontend error/retry handling, **not an actual storage outage or backend fault**.

Artifacts: `settings-network-failure.png`, `settings-http500-injection.png`. Do not use the earlier interrupted screenshot as pending evidence; reliable pending facts above are atomic DOM/counter observations.

### Progressive enhancement

Connected Playwright to the worktree browser endpoint obtained with `./dev-cli browser get cdp-url`, without reading/copying saved auth. Used an already authenticated owner page; CDP `Emulation.setScriptExecutionDisabled` true, then full navigation to settings. Filled only Internal conversation description and submitted real form. HTTP POST **200**. Result and subsequent reload both contained `Round2 no-JavaScript progressive POST`. Restored script execution in finally cleanup. `nojs-result.log` and `settings-nojs.png` retain evidence. No-JS file upload was not independently tested.

## 14 — canonical moderation

1. Owner participant route → Your statement → submit statement #2.
2. Owner overview → Reject → Other → required Comment → Reject statement.
3. Statement inventory rendered Denied with original wording plus custom reason; Pending 0 / Published 1 / Denied 1.
4. Click statement → canonical detail → reload. Original wording, reviewer owner, timestamp, Other/custom reason persisted. Existing one Agree response retained. Prior AI record still displayed separately as non-final.
5. Owner later submitted #3. After owner changed local test identity's grant to Conversation moderator, that identity's actual overview exposed Reject/Approve and no settings/lifecycle actions. It rejected #3 through the same Other/comment UI. Reloaded inventory showed Pending 0 / Denied 2.

**UI inconsistency:** statement list says **Denied**, canonical detail badge/Moderation status says **Rejected**, reason label says **Rejection comment**. Exact routes are B`/statements` and B`/statements/ca4f6833-6521-4813-b7aa-62cb1da75fbf`. No code changed.

Artifacts: `denial-list.png`, `denial-detail-reload.png`, `scoped-moderator-denied.png`.

**Live participant gate remains open.** Bounded isolated public-participant attempts did reach the pending #3 voting card once after answering the actual special card (see `participant-before-denial.png`). The final dual-context attempt timed out waiting for the selected statement before any moderation action. The later scoped-moderator denial ran separately. There is **no trustworthy same-mounted-page before/after live-removal assertion**, no `participant-after-live-denial.png`, and no claim that absence after a fresh anonymous session proves live removal. Temporary anonymous participation/card responses from these real attempts were retained.

## 01/03/19 — consent, observer, scoped moderator, ambassador-only

### Normal signup and organization consent

Normal `/auth/sign-up` UI created the `.test` identity and showed Check your inbox. Initial automation incorrectly waited for a URL change/API call; this app returns a successful form result on the signup page, not automatic navigation. Development users UI confirmed a permanent unverified account with no memberships, not a fabricated seeded role. Used normal dev CLI login for that existing app-created identity afterward; this does not verify actual email delivery or verified-login onboarding.

Owner Members → local `.test` email, default Participant → Invite to organization. Invitation acceptance was opened as test identity using the generated link held in script memory; identity clicked **Accept and join organization**. No membership existed before acceptance. Account afterward showed demdis membership, but no Open workspace.

### Observer

Owner B`/access` → Search organization members by local email → Read-only observer → Set access. Test identity Account then gained Open workspace. Clicking it led to scoped Conversations:

- sidebar only Conversations; no organization Overview/Members/Sources/Settings;
- explanatory scope copy;
- All 1 / Open 1, only `UI verification canonical final`;
- no organization totals/member count or unassigned draft row;
- B overview is read-only, no lifecycle/settings/moderation controls;
- B`/flow/1232556a-b896-4923-a927-65bd366c51c2` shows question/type, **no individual answer identities, answer table, editor or remove control**.

Real authenticated GETs: Members **403**, Sources **403**, org Settings **403**, B Settings **403**. Unassigned app-created control draft **403**. An earlier guessed nonexistent slug returned 404 and is not cross-conversation authorization evidence.

Direct empty POST probe to canonical card returned HTTP **403**, action error **You do not have permission to access this conversation.** Empty settings POST returned HTTP 200 / serialized action failure **400**, because it was invalid form data; **not proof of valid-payload server mutation denial**. Full valid-payload settings/cross-conversation mutation probes remain open.

Observer report navigation was visible and an existing reports GET returned 200. This is not evidence of report creation rights or schema-ready report functionality. No new analysis/report capability is inferred. The guessed `/analysis` route returned 404; it is not a meaningful analysis authorization test.

### Scoped moderator

Owner Access selected Conversation moderator and Set access (real POST); test identity saw pending moderation actions and successfully denied #3. List source cells showed Participant in this sampled page. No organization-wide role was changed. Complete identity-read, export/report-mutation and cross-conversation moderator matrix remains unverified.

### Ambassador-only

Owner created conversation ambassador invitations through B`/ambassadors`. Owner revoked this test identity's scoped grant through B`/access` (Revoke disappeared). Then test identity explicitly accepted ambassador invitation.

- Account retained Open workspace.
- Workspace sidebar only Conversations. Status counters represent one assigned open conversation. Region **Your ambassador conversations** contains only the assigned disposable conversation; no org overview/member totals or ordinary admin table row for control draft.
- Clicking assigned item opens B`/ambassador`: only Ambassador conversation tab; channel/source link builder and View overall conversation report public link. No settings, moderation, Analysis or Reports admin controls.
- Members and unassigned control conversation return **403**.
- Fetches to B, B`/settings`, B`/reports`, B`/statements`, B`/flow` finish HTTP 200 **after redirect to B`/ambassador`**. These are restricted canonical redirects, not page grants. Earlier bare status-only 200 observations were corrected by checking `response.redirected` and final URL.
- `/analysis` 404 remains a nonexistent-path observation, not proof of backend analysis authorization. No report creation or new report/iframe path was exercised.

Artifacts: `scoped-observer-discovery.png`, `observer-card-no-identities.png`, `ambassador-only-discovery.png`, `ambassador-only-overview.png`.

## Evidence and remaining work

Ignored evidence directory: `.dev/verification-2026-10-17-round2/`.

- Screenshots above; `nojs-result.log`, `live-denial-result.log` (timeout, not pass), `signup-route.log`, `disposable-route-redacted.log`.
- Reproduction helpers remain ignored: `nojs.cjs`, `signup.cjs`, `set-scoped.cjs`, `accept-invite.cjs`, `accept-ambassador.cjs`, `live-denial.cjs`. Failed helpers/timeouts are retained rather than represented as passing automated tests. Signup helpers generate passwords only in memory and never print/save them.
- Route logs collected with 5184 CLI `logs --route ... --since 35m --limit ... --expand`; disposable log stream redacted long opaque identifiers/invitation segments before writing.
- **Evidence-handling caveat:** one browser body-text diagnostic while creating an ambassador invitation inadvertently included the generated relative invitation URL in the tool transcript. It was not copied to report or saved evidence files. Treat that transcript as sensitive; no token is repeated here. Later invitation scripts suppressed raw URLs. Browser/account credentials and saved auth files were never exposed.

Open gates, not all-passed: missing visual pending state, full valid-payload scoped mutation matrix, participant live eligibility/late-vote rejection, full immutable event-ledger inspection, real email verification/delivery, expired-resend integration, and every migration-dependent report/iframe check. No unit/mock test result is substituted for these backend gates. Final localization/build/checks belong to their owners after this explicit browser release.
