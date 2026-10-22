# UI runtime verification — round 3

Actual local application/browser verification on 2026-10-18, after coordinator GO and schema-ready handoff. **Partial acceptance with precise defects and remaining gates below; not an all-passed report.**

## Ownership, target, safety and release

- All application CLI invocations used **`JUNO_URL=http://localhost:5184 ./dev-cli`**. Never targeted 5173/5183. Browser scripting attached through the CDP endpoint returned by that CLI, using its existing authenticated browser context; no saved auth files/cookies were read, copied or manually changed.
- Actor throughout: owner `themis_user_1`. No login/role/consent/grant changes were needed. Final live CLI status verified the same identity; final `/account` document had **`lang=en`**. **Browser closed successfully and CLI/auth/browser ownership is released.** Saved development authentication remains available; it was not revoked.
- Coordinator supplied the applied-0022/schema-ready state. This tester did not apply/check migrations against SQL, seed/reset databases, edit schema/source/configuration, start workers/providers, drain queues, build, run full suites/E2E, or commit.
- All new durable mutations were normal UI actions on a new app-created scratch conversation. No imported conversations, opinions, votes, grants or historical fixtures were changed. Existing round-2 disposable conversation was read only. Reused its existing `Round2 Scoped Verification` source without changing that source.
- Wrote only this report, the settings-review appendix and ignored helpers/evidence under **`.dev/verification-2026-10-18-round3/`**.

## Summary

| Gate | Actual result |
| --- | --- |
| English/Slovak document language and route chrome | **Sampled PASS:** ten distinct surfaces per locale; HTTP 200 and matching document `lang`, headings/navigation/empty states. Not native-speaker or exhaustive accessibility/copy acceptance. |
| Settings pending and duplicate prevention | **PASS:** real enhanced POST held before backend forwarding; visible English `Saving…` / Slovak `Ukladá sa…`, explicit disabled and busy state; duplicate attempts produce one POST; successful canonical reconcile and unlocked recovery. |
| Settings failure preservation and actual retry | **PASS for controlled frontend faults:** rejected network request and injected HTTP 500 retain selected file/upload intent/title/description; ordinary backend retries succeed. Not actual backend/storage-outage testing. |
| Settings no-JS | **PASS:** final independent actual native POST HTTP 200, enabled submit, inline `Settings saved.`, persisted after reload. Text-only save, not native file-upload acceptance. |
| Pending accessibility | **Defect/qualification:** actual Chromium AX tree has no saving-label node while entire fieldset is inert; focus falls to BODY. Controls can be focused again afterward, but pending announcement/focus restoration is not supplied. |
| Moderation localization/authored content | **PASS with residual defect:** new scratch opinion denied through real localized UI, custom authored reason and original opinion retained after reload; detail displays raw **`OTHER`** code in Slovak. |
| New-schema iframe admin | **PASS sampled:** required source, invalid HTTP/path origins rejected with Slovak validation; exact HTTPS origin creates placement; edit retains source/channel/origin/description; disabled only new owned placement. Actual cross-origin iframe/attribution/HTTPS embedding is **not tested**. |
| Canonical flow + legacy redirect | **PASS sampled:** created owned information card in Slovak; authored title unchanged, canonical detail/empty-answer chrome localized; legacy answer-detail GET redirects to actual canonical card URL. |
| Retired org setup GET | **PASS:** authenticated GET redirects to organization Settings. |
| Retired org setup native POST | **Defect:** all four named actions return HTTP **303** to Settings with redirects disabled, not 410. Enhanced JSON responses carry failure status 410 inside HTTP 200. |
| Saved report naming/edit/copy/output warnings/projections | **OPEN:** sampled owned fixtures lack a completed canonical/exploratory result; did not fabricate one or enqueue work/start a worker. Empty reports/exploration chrome works. |

## Retained owned records

Let **R** = `/o/demdis/admin/conversations/ui-runtime-round3-2026-10-18`.

- Created scratch conversation `UI runtime round3 2026-10-18`, retained as **draft**, English content language, with small generated cover image uploaded through the actual settings action. Final internal description: `Round3 final no-JavaScript verified native POST`.
- Created one placement described `Round3 owned placement`, exact origin `https://example.com`, existing source `Round2 Scoped Verification`, fixed channel `round3-channel`. Placement is now **disabled** via its normal UI. No host/browser-selected transport mode was exposed in this form. No real page was hosted at the example origin.
- Created information card `Round3 authored card title`, body `Round3 authored card body stays English.`, fixed step 1. Retained it; did not remove history.
- Created opinion #1 `Round3 authored opinion must stay English.`; denied through the inline moderation form with `Round3 authored custom denial reason stays English.`. Reloaded detail retained original wording and custom reason, denied state, reviewer and timestamps. Zero votes on this scratch opinion. Existing original/demo opinions and their votes were untouched.

## Settings: actual request and state evidence

Attached to the authenticated CLI browser with Playwright, without importing or modifying saved state. Installed a route handler restricted to R`/settings` POST, held the first request **before real forwarding**, and captured DOM/screenshot evidence. During the held English request:

- label `Saving…`, `button.disabled=true`, `aria-busy=true`, fieldset inert;
- selected `round3-success.png`, file count 1 and `coverImageAction=upload`;
- submitted title included surrounding spaces; textarea had surrounding spaces;
- a second DOM button click plus `form.requestSubmit()` did not create a second POST;
- release forwarded the actual request; HTTP 200; title/description normalized by the actual server and reconciled in the UI; uploader file count 0/intent keep; POST count remained 1; reload preserved the saved description.

For network rejection and serialized HTTP-500 injections, each attempt retained its selected named file (`round3-network.png` / `round3-http500.png`), upload intent, title and edited description, with helpful localized alert and unlocked Save. Screenshots show preserved textarea values. Removing only the interception and saving again completed actual backend uploads, cleared intent to keep and removed the alert. These are browser-local transport fault tests, not an induced database/R2 outage. This runtime probe did not independently count success-toasts; component tests cover their calls, and no runtime toast-count acceptance is claimed.

The Slovak held-request check independently captured `lang=sk`, `Ukladá sa…`, disabled/busy, one POST, preserved textarea content, and focus recovery capability after success. Screenshot visually confirms the changed pending label. **Actual `Accessibility.getFullAXTree` contained no saving-label node**, although Playwright's DOM-derived `ariaSnapshot()` in the English probe included the label. The CDP result is the relevant accessibility qualification: inert removes the descendants from the exposed tree. Focus during pending was BODY; explicitly focusing Save afterward succeeded. This is not a stuck-disabled defect, but neither DOM busy attributes nor programmatic refocus prove an announced pending state or automatic return of the user's focus.

The final dedicated no-JS probe opened an authenticated sibling page in the same CLI context, disabled JavaScript through CDP before loading settings, filled the internal description and submitted the real native multipart form. **POST 200**, enabled submit, actual inline `Settings saved.`, textarea value immediately correct and still correct after full reload. Restored scripting and closed that sibling page in finally. No-JS native file upload was not exercised.

Evidence: `settings-progress.json`, `settings-pending.png`, `settings-network.png`, `settings-http500.png`, `final-results.json`, `sk-settings-pending.png`, `nojs-results.json`, `settings-nojs.png`.

## Locale and authored-content smoke

Sampled in **both en and sk**: account overview, account settings, organization workspace overview, R overview, settings, opinion inventory/moderation, distribution, reports, exploratory analysis and special-card inventory. English HTTP-200/document-language results are in `smoke-final-results.json`; Slovak evidence is split across `smoke-results.json`, screenshots and recorded initial smoke output (the later six-surface helper replaced its earlier four-surface JSON file). All ten Slovak documents were actually observed with `lang=sk`, not inferred from a cookie.

Additional Slovak checks:

- Real language submenu/selection through UI; no cookie/configuration hacks.
- Mobile 390px sidebar dialog contains **`Bočný panel` / `Zobrazuje bočný panel na mobile.`**; navigation/account chrome localized. Actual global meta description: **`Juno – platforma na hlasovanie účastníkov`**.
- Invalid iframe locator GET: HTTP 404, document `lang=sk`, **`Vložený obsah nie je dostupný.`**.
- Reports empty state: **`Zatiaľ neboli vytvorené žiadne odkazy na reporty.`**; exploration source/answer-condition/opinion-influence/output-card controls and explanatory copy rendered in Slovak.
- Actual moderation rejection form had localized required reason label, disabled confirmation while empty, `Zamietnuť názor` and `Zrušiť`; subsequent detail retained authored English opinion/reason. Raw `OTHER` remained visible under the localized rejection-comment heading — a concrete residual presentation issue, not authored text to translate.
- Created card title remained the authored English title in Slovak inventory and canonical detail; existing round-2 card question also remained authored content in the exploration output-card selector. Account organization/user/conversation names remained content rather than being replaced by platform translations.

No complete screen-reader/keyboard audit or all-six-locale semantic review is claimed. Mobile dialog is tested; saved-report dialogs require completed-result state and remain open.

Evidence: `sk-account.png`, `sk-account-settings.png`, `sk-workspace.png`, `sk-overview.png`, `sk-settings.png`, `sk-moderation.png`, `sk-distribution.png`, `sk-reports.png`, `sk-analysis.png`, `sk-flow.png`, `sk-flow-detail.png`, `sk-moderation-detail.png`, `sk-mobile-sidebar.png`, `extra-results.json`, `smoke-final-results.json`.

## New iframe admin, flow and retirement details

Actual placement creation rejected `http://example.com` and `https://example.com/path` with localized origin-validation feedback. Reselected required source after native validation round trips, then successfully created with `https://example.com`; editing showed exact saved description, origin, fixed channel and source. Initial no-source Create was disabled. Only this newly created placement was disabled, with Enable subsequently visible. Invalid submission round trips cleared the create-form source/fields; this is a UX observation, not settings-save input-loss evidence. No new host setup or transport choice was required.

This establishes real administration/repository/schema integration, **not** allowed/denied frame ancestry, loader sandbox/HTTPS behavior, identity continuity, source/channel attribution on participant events, source influence on results, or readonly handling of historical placements. Those require the separately owned faithful host/private E2E checks. No unrelated legacy placements were changed.

Canonical card detail was read after awaiting its actual `/flow/[id]` URL. Fetching its matching legacy `/answers/[id]` yielded redirected=true, final canonical URL match and HTTP 200. The initial helper incorrectly derived the ID before navigation finished and got 404; it was corrected and the successful actual redirect is recorded, not inferred from that initial failed probe.

Retired organization setup:

- GET redirects to `/o/demdis/admin/settings` and ends HTTP 200.
- Default unnamed POST has no action and returns 404; that initial probe is **not** the named-action contract.
- Four actual named actions (`updatePolicy`, `createHost`, `updateHost`, `setHostStatus`) with enhanced JSON headers return HTTP 200 carrying `{type: failure, status: 410}` — normal Kit enhanced serialization.
- **Native `Accept: text/html` POSTs with `maxRedirects: 0` return HTTP 303 to `/o/demdis/admin/settings` for all four actions**, not HTTP 410. Browser fetch manual mode first showed opaque redirects; authenticated Playwright request-context probes resolved the actual status without following it. This is consistent with the route load's unconditional redirect winning during native failure rendering. It is a precise native retirement-contract defect; no record was created/updated by these retired calls.

Evidence: `distribution-results.json` (opaque locator scrubbed), `sk-distribution-invalid.png`, `extra-results.json`, `final-results.json`, `retired-native-results.json`.

## Reports/analysis gate

The existing round-2 disposable conversation's canonical Analysis displays **`Analysis is being prepared` / enough-responses guidance**. Its exploratory workspace has **no recent exploratory analyses**. The new scratch fixture has no completed result and empty reports. Inspected these actual pages and output-card selection chrome, but did not create fake completed runs/results, mutate imported conversations, start/drain an analysis worker/queue, or pretend empty-state coverage proves saved-report publication.

Therefore saved-report naming/edit/copy, save-dialog warning/output selection, public safe frozen projection and completed-run cohort behavior remain **unverified here**. A trusted completed result/worker-backed controlled fixture is required. Actual HTTPS iframe behavior likewise remains for the private host/E2E owner.

## Runtime logs and failed attempts retained

Read unified logs through the 5184 CLI; saved only whitelisted sanitized method/status/route/action/duration fields. `sanitized-runtime-logs.json` contains **121 matching scratch server records** in the sampled window, **0 matching client records**, and **0 client warn/error records** in the returned window. These are bounded log-query counts, not all-time absence claims. Settings server POST records show successful `conversation_settings_updated` outcomes; distribution invalid requests produced actual 400s. A very slow early settings/native request took about **59.2 s**, explaining why a 30s response waiter failed; final dedicated no-JS verification subsequently passed.

**Three real logged HTTP 500s** were also observed during this pass: two card-detail GETs at 13:30:57Z and one distribution GET at 13:32:07Z. All had `TypeError: Cannot read properties of null (reading 'function')`, mapped by development SSR to `src/routes/+layout.svelte:55:27` / `:53:26`. Current source is shorter than those mapped locations, so these are not reliable editable source-line identifications. Later repeated actual GETs to both surfaces passed. Retained in `sanitized-transient-errors.json`; **do not erase or reclassify these as passes**. Root cause/production reproducibility remains unestablished and belongs to the coordinator. Other logged errors include the deliberate malformed legacy URL/default unnamed retired-action 404 probes, not hidden backend acceptance failures.

Helpers also retained initial hydration-timing/file-selection failures, a 5s late-success waiter timeout, menu-target/navigation aborts and an interrupted no-JS attempt. Several automated interactions were too early for hydration or navigated before completion; successful reruns waited on meaningful menu/URL/state conditions. These aborted attempts are not additional passing tests, and they are not proof that a selected file was dropped during a completed save. The final dedicated no-JS run used 120s operation limits for genuine server response completion, without changing any application/test assertions.

## Handoff findings and remaining gates

1. **Native retired setup POST contract:** four native named POSTs return 303, not expected 410.
2. **Pending accessibility:** visible pending state works, but inert removes busy label/control from actual AX tree and focus falls to BODY; no independently exposed pending status/automatic focus recovery established.
3. **Residual localization:** Slovak moderation detail displays platform code `OTHER`.
4. **Transient runtime stability:** three logged SSR 500s above; later successful GETs do not explain them.

No source fixes attempted. Scope grants/observer/ambassador matrix, real email flows, append-only ledger inspection, mounted-participant live removal, production HTTPS iframe behavior and completed-run report publication remain with their owners. The original initial-pass component result remains **8/8 Chromium tests passed**, not a full-suite or runtime-test-count claim. Browser/auth ownership is released with original owner identity and English document language restored.
