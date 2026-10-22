# Integrated UI runtime verification

Verification-only pass, 2026-10-18 approximately 11:33–11:52 UTC, against the actively changing saved tree in `/Users/beowulf/code/demdis/juno`.

## Scope, safety and ownership

- Read `AGENTS.md`, `docs/development.md`, browser-automation skill, administration/access-control docs, tickets 01/03/05/13/15/19, `first-implementation-reviews.md`, `implementation-reviews-round2.md`, and runtime/verification notes. Inspected current settings reconciliation, overview clipboard handling, and canonical card server boundary; did not equate mocked tests with persistence.
- Every CLI invocation used **`JUNO_URL=http://localhost:5184 ./dev-cli`**. Only 5184 was used as application evidence. `curl --max-time 15 -s -o /dev/null -w '5184 HTTP %{http_code}\n' http://localhost:5184/__dev/users` returned 200; `lsof -nP -iTCP:5184 -sTCP:LISTEN` identified node PID 487. Did not touch 5173/5183.
- No application edits, commits, migrations, seeds, resets, ingest, full suite, E2E setup, external-site writes, or imported-conversation mutations. Only this report and ignored verification artifacts were written by this verifier.
- Created one disposable conversation through the authorized app UI as `themis_user_1` (organization owner), then a card and one participant opinion through the app. All data/history retained; no archive/delete operation performed.
- **Browser/auth ownership released at completion.** `... browser close` succeeded. Saved CLI auth files were not printed, edited, or replaced. Browser's last UI identity was `themis_user_13` (Pajka, no organization memberships); saved CLI identity remains the pre-existing state and is not equivalent to that browser identity.

## Status summary

| Ticket | Status for this pass | Evidence / remaining work |
| --- | --- | --- |
| 15 | **Partial — core save/upload/failure persistence verified** | Real normalized save, second unchanged save, reload, next edit/save/reload, cover upload consumed to `keep`, stable cover URL, validation failure retains input/file and no success. Pending lock and no-JS path not independently exercised. Concurrent HMR interrupted some attempts; clean successful sequences distinguished below. |
| 01 | **Verified for sampled existing identities** | Owner: two memberships, only demdis workspace link; demo participant-only membership has no admin entry. Moderator: one demdis workspace link and actual navigation. No-membership account: section absent, profile/history retained. Scoped-grant/ambassador identity not available in sampled local users; not implied verified. |
| 05 | **Partial** | Real clipboard success UI, injected clipboard denial fallback, distribution dialog channel preview and keyboard Escape/focus restoration; compact counters and actual pending queue approve → reload → Published table row. No observer/read-only queue comparison, multi-item skip/reject, or full keyboard traversal test. |
| 13 | **Partial — canonical results and redirects verified** | Real inventory → zero-answer detail → edit/save → reload; actual participant answer produces distribution and identified answer row for owner. Moderator has results but no edit/remove controls; outsider GET and direct action POST 403. Answers index/detail redirects work. Viewer-with-flow-only identity, answered-card lock/stale guards, ordering and archive round trip remain unverified. |
| 03 | **Partial** | Owner and organization-moderator workspace entry; moderator has no Members nav/count; direct `/o/demdis/admin/members` is 403. Scoped-only/ambassador assignment discovery and inaccessible count isolation not established. |
| 19 | **Partial / scoped authorization verification deferred** | New observer/conversation-moderator headings/search render in Access, including English temporary copy under Slovak. No existing participant-only demdis identity was available for a safe scoped grant matrix; did not alter imported membership roles or onboard outsiders merely to manufacture it. |

These statuses do not declare tickets fully finalized or localization complete.

## Disposable records retained

- Organization: `demdis`.
- Conversation created with title `UI verification 2026-10-17 disposable`, internal description `Disposable runtime verification; preserve history.`
- Stable route base **B**: `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
- Final saved title: `UI verification canonical final`; description: `Canonical description two`; butterfly disabled. Conversation opened using the existing confirmation UI, and left open.
- Canonical card ID **C**: `1232556a-b896-4923-a927-65bd366c51c2` (single choice, step 1; options First/Second); final question `Disposable canonical question edited`.
- One actual participant answer: First, by the signed-in owner through `/o/demdis/c/ui-verification-2026-10-17-disposable`.
- One opinion: `Disposable pending opinion for runtime queue verification.` Submitted via participant UI and approved by organization moderator `themis_user_2`. Retained as Published.
- Managed cover path retained: `/o/demdis/c/ui-verification-2026-10-17-disposable/cover/8c3540d8-c73e-42c6-b21a-3f756d9d84b9`.

## Authentication and transient integration failures

Exact attempted commands:

```sh
JUNO_URL=http://localhost:5184 ./dev-cli auth status
JUNO_URL=http://localhost:5184 ./dev-cli auth login --user-id themis_user_1
JUNO_URL=http://localhost:5184 ./dev-cli browser open http://localhost:5184/__dev/users
JUNO_URL=http://localhost:5184 ./dev-cli browser snapshot -i
```

- `auth status` twice timed out (`DOMException TimeoutError`). Later unified logs show `/api/auth/get-session` unmatched 404.
- `auth login` failed before replacing state: previous-session revocation at `scripts/dev-cli.ts:140`, `/api/auth/sign-out` returned 404. No auth files were manually removed to bypass it.
- Used the authorized `/__dev/users` **Sign in as user** UI instead; server logs confirmed actual `themis_user_1` requests. Switched later via that same UI to `themis_user_13` and `themis_user_2`.
- Subsequent navigations used `browser eval 'window.location.assign("http://localhost:5184/…")'` then `browser wait --url '…'`, rather than `browser open` which reinjects the old saved CLI state. Never evaluated/printed cookies, storage state, or tokens.
- Concurrent source HMR repeatedly reloaded pages, closing dialogs/menus and sometimes resetting unsaved work. Some locator failures and timeout attempts are therefore not feature-pass evidence.
- At 11:40–11:41, settings and Account reloads returned 500: **`ReferenceError: asc is not defined`** in `repositories/ambassadors.ts:870`, through `organization-navigation.ts:26` into admin/account layouts. Did not edit it. Later fresh owner navigation recovered without verifier intervention; subsequent successful save/results tests ran against the newer saved tree.
- First settings submission was interrupted during `update`/load invalidation by `TypeError: Failed to fetch`, and then the `asc` failure. On recovery, reload showed its trimmed canonical values persisted. This alone was not used to prove toast/reconciliation.
- Earlier logs also contain generated Paraglide `ERR_LOAD_URL` for `conversation_statement_progress.js` during concurrent localization. No generated files were repaired by verifier.
- No `steer_subagent` tool was available (tool discovery returned none). Root causes were reported in the verifier's progress message, not silently patched.

## Commands and meaningful observations

All commands below use the prefix `JUNO_URL=http://localhost:5184 ./dev-cli`; abbreviated `browser …` entries retain that exact prefix. Ref IDs are snapshot-local; role/name commands were preferred after HMR invalidated refs.

### Account and role navigation (01 / scoped 03)

1. `/__dev/users`: owner sign-in via `browser click @e18` after fresh snapshot.
2. Navigate `/account`, `browser wait --url '**/account'`, `browser snapshot -i`:
   - owner has demdis and Juno Demo memberships;
   - only demdis exposes **Open workspace** (demo is participant-only);
   - clicking it reaches `/o/demdis/admin`, showing authorized summary links and sidebar.
3. From owner workspace, **Create conversation** → fill Title/Internal conversation description → **Create draft**. Canonical B created and loaded, proving the link leads into a usable authorized workspace, not a mock.
4. `/__dev/users` sign in Pajka via `@e51`; navigate `/account`: no Your organizations region; Edit profile and My conversations remain. Screenshot `account-no-memberships.png`.
5. Sign in moderator via `/__dev/users` `@e21`; `/account` shows only demdis and **Otvoriť pracovný priestor**. Click reaches actual organization overview. No Members entry/count. Direct navigation `/o/demdis/admin/members` → rendered 403.
6. Account membership/role evidence: `account-owner.png`, `account-moderator-sk.png`.

### Real settings saves, canonical reconciliation, upload and failure (15)

Route B`/settings`.

1. Initial English edit: `fill @e45 '  UI verification canonical one  '`, `fill @e46 '  Canonical description one  '`, toggle butterfly, Save. Interrupted by HMR/layout 500 as described above. After recovery, actual reload contained trimmed title/description and butterfly false.
2. Clean Slovak sequence:
   - `browser fill @e45 '  UI verification canonical two  '`;
   - `browser fill @e46 '  Canonical description two  '`;
   - `browser click @e44`;
   - `browser wait --text 'Nastavenia boli uložené'` succeeded;
   - DOM inspection: title `UI verification canonical two`, description `Canonical description two`, exactly one toast `Nastavenia boli uložené.`. See `settings-canonical.png`.
3. `browser find role button click --name 'Uložiť zmeny'` unchanged; success text observed; `browser reload` then DOM inspection retained both canonical values; snapshot retained butterfly false. This is real server-backed repeat-save/reload evidence, not the component refresh double.
4. Uploaded a real local PNG using:
   `browser upload 'input[type=file]' /Users/beowulf/code/demdis/juno/.dev/verification-2026-10-17/overview-dialog.png`, then Save.
   Success toast observed. DOM afterward: managed cover URL above, file count **0**, `coverImageAction=keep`. Thus the successful file intent was consumed.
5. Another unchanged Save and reload retained the exact same managed cover UUID/path. One wait-for-toast attempt timed out amid HMR; the saved URL before and after reload was nevertheless identical. A temporary `window.__coverBefore` comparison returned false because HMR erased the window property; **that comparison is not evidence of a changed URL**. Literal recorded URLs were identical.
6. Failure test: whitespace title `'  '`, description `Keep failure input`, select PNG again, Save. Real server validation alert: `Skontrolujte povinné nastavenia a skúste to znova.` DOM retained whitespace title, useful description, selected file count **1**, `coverImageAction=upload`; zero success toasts. See `settings-failure.png`. Did not treat this validation failure as proof of an R2 storage-outage failure.
7. Reload discarded that unsaved failure attempt, then clean next edit:
   `browser find role textbox fill '  UI verification canonical final  ' --name Názov`; Save; success text; DOM immediately `UI verification canonical final`; reload retained final title, description and same cover UUID.
8. R2 local path therefore worked for a real upload/read/repeated-save sequence. Storage-outage behavior, forced pending duration/lock, no-JavaScript submission, all rich text/language/access/custom-button fields were not independently tested. `settings-save-one.png` is the earlier 500 evidence, **not a successful save screenshot**.

### Overview hierarchy, dialog, copy and real queue (05)

Route B.

- Draft: prominent Open voting, adjacent Copy voting link, disabled Public report, Distribution link dialog trigger; compact four counters and one next-item area. No duplicate pending full list.
- `browser find role button click --name 'Copy voting link'`: DOM button changed to **Copied**, role=status `Conversation link copied to the clipboard.` Actual `navigator.clipboard.readText()` was denied by browser permission, so read-back clipboard contents are not claimed.
- Explicit clipboard failure injection (browser-local, no app edit): override `navigator.clipboard.writeText` to reject `NotAllowedError`; click same button. Selectable **Canonical voting URL** textbox contains the full correct canonical URL. Screenshot `copy-denied-fallback.png`. Reload removed injection. This verifies the corrected failure fallback, not OS clipboard permission handling itself.
- Distribution trigger → fill **Kanál** `runtime-check`: **Náhľad odkazu** became `/o/demdis/c/ui-verification-2026-10-17-disposable?channel=runtime-check`; click copy control. `Tab` moved focus to **Zavrieť** inside dialog; `Escape` removed dialog and restored focus to **Distribučný odkaz**. Earlier dialog screenshot `overview-dialog.png`. Full Shift+Tab/focus-wrap coverage not claimed.
- Owner clicked Open conversation and confirmed **Open this conversation?**; participant route became usable and Public report became a link. Existing lifecycle confirmation preserved.
- Participant UI submitted the opinion above. Owner overview showed one next pending item with Reject/disabled Skip/Approve and counts Votes 1 / Participants 1 / Statements 1; screenshot `overview-pending.png`.
- Switched to real organization moderator. Same next-item Approve action visible; no lifecycle/settings actions. Click **Approve**, reload: queue clear, item no longer awaiting review.
- Click **View all opinions**: full table contains same opinion as **Published**, Pending 0 / Published 1. Screenshot `opinion-approved-moderator.png`. No imported statements modified.
- Read-only observer comparison, multiple-item skip, reject/comment failure path remain open.

### Canonical card inventory/detail/edit/results and legacy routing (13)

1. B`/flow`: Special cards → Add new card → single choice. Enter question `Disposable canonical question`, options First/Second, Create card. Inventory shows linked question, separate edit action and Remove.
2. Click question → B`/flow/`C: actual zero-answer summary/distribution and empty answer table, with collapsed **Upraviť kartu** details and Remove. Screenshot `card-detail-zero.png`. No Answers navigation tab.
3. Expand editor using `browser find text 'Upraviť kartu' click`; change question to `Disposable canonical question edited`, Save. Returned to inventory `?updated=C`; reload retained changed question. No card ordering/deletion changes.
4. Explicit direct legacy URLs:
   - B`/answers/`C → `browser wait --url '**/flow/C'` succeeds, canonical detail URL;
   - B`/answers` → `browser wait --url '**/flow'` succeeds, canonical inventory.
5. Owner opened actual participant route, selected First, Continue. Canonical detail afterward shows one response with First and the authorized owner identity/date; screenshot `card-detail-one-response.png`. This is live whole-conversation data from a real submission, not a fixture or analysis-only view.
6. Organization moderator direct detail: graph/summary and answer table available, no edit/remove controls; screenshot `card-moderator.png` (captured at zero-answer stage). This is expected because moderator has participantData read but not flow manage; it does not prove a flow-only viewer's privacy gate.
7. Pajka (no memberships) direct canonical detail → 403, screenshot `card-outsider-denied.png`. Direct domain action probe on this same disposable card:
   `browser eval 'fetch("/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable/flow/1232556a-b896-4923-a927-65bd366c51c2",{method:"POST",headers:{"x-sveltekit-action":"true","accept":"application/json"},body:new FormData()}).then(async r=>({status:r.status,result:JSON.parse(await r.text()).type}))'`
   returned **403**, result **error**. No authorized mutation occurred.
8. Archive/remove confirmation/retained-history round trip, stale revision rejection, answered-card edit lock, and genuine flow-only viewer response-identity suppression remain unverified. Kept card and response intact.

### Non-English locale and expected temporary English

On no-membership Account, actual menu interaction:

```sh
JUNO_URL=http://localhost:5184 ./dev-cli browser find role button click --name 'Pajka pzvolenska@demdis.sk'
JUNO_URL=http://localhost:5184 ./dev-cli browser find role menuitem hover --name Language
JUNO_URL=http://localhost:5184 ./dev-cli browser find role menuitemradio click --name Slovenčina
JUNO_URL=http://localhost:5184 ./dev-cli browser wait --text Prehľad
JUNO_URL=http://localhost:5184 ./dev-cli browser eval '({lang:document.documentElement.lang,heading:document.querySelector("h1")?.innerText})'
```

Result: **lang `sk`, heading `Prehľad`**; screenshot `account-sk.png` (overwritten with the successful Slovak capture after an earlier HMR-cancelled menu attempt). Moderator Account also displayed localized organizations/workspace chrome. Settings saves and validation above ran in Slovak.

Localization is actively being finalized elsewhere. Expected temporary English observed under Slovak included **Open voting**, **Copy voting link**, **View all opinions**, **Conversation destinations**, **See all conversations**, **Assign conversation access**, **Find an organization member**, **Search organization members**, **Current observers and conversation moderators**, **Open this conversation?**, and some Toggle Sidebar chrome. Participant route with English-only conversation switched display back to English. This pass does **not** claim all locales or chrome finalized.

## Evidence and logs

All screenshots/logs below are ignored under `.dev/verification-2026-10-17/` (confirmed with `git check-ignore`):

- `account-owner.png`, `account-no-memberships.png`, `account-sk.png`, `account-moderator-sk.png`
- `overview-dialog.png`, `overview-pending.png`, `copy-denied-fallback.png`, `opinion-approved-moderator.png`
- `settings-save-one.png` (interrupted 500), `settings-canonical.png`, `settings-failure.png`
- `card-detail-zero.png`, `card-detail-one-response.png`, `card-moderator.png`, `card-outsider-denied.png`
- `ui-errors-initial.log`, `ui-errors-final.log`, `ui-unified.log`, `ui-unified-final.log`, `disposable-route.log`

Exact unified log commands (same 5184 prefix):

```sh
./dev-cli logs --since 12m --level error --limit 80 --expand > .dev/verification-2026-10-17/ui-errors-initial.log
./dev-cli logs --since 30m --level error --limit 160 --expand > .dev/verification-2026-10-17/ui-errors-final.log
./dev-cli logs --since 30m --limit 500 --expand > .dev/verification-2026-10-17/ui-unified-final.log
./dev-cli logs --route /o/demdis/admin/conversations/ui-verification-2026-10-17-disposable --since 30m --limit 250 --expand > .dev/verification-2026-10-17/disposable-route.log
```

Logs retain the actual HMR/client invalidation and missing-`asc` failures, plus subsequent successful page/action requests; intentional unauthorized probes produce expected 403 records. No claim of a clean zero-error session. The verifier did not modify other agents' work to make the checks pass.
