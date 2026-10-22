# REALAPP13 — canonical special-card consolidation

**CURRENT BOUNDED FUNCTIONAL RUNTIME PASS: 12 PASS / 0 FAIL / 0 BLOCKED — parent review accepted in this bounded scope.**
Actual normal Root application, **http://localhost:5184 only**, 2026-10-19 **01:22–01:36 UTC**.
No implementation, full-suite, analysis-pipeline, all-23 or new translation-policy acceptance is implied.
At the13 handoff, ticket14 had not started. Missing analysis did not block these independent canonical-card cases.

## Boundaries and evidence method

Read project AGENTS, development/frontend/access/conversation-administration guidance, browser-automation skill, full ticket13, canonical matrix and historical rounds6/7/8. Traced the canonical inventory/detail/editor action and request-bound organization repository. Every command used installed Node24.22.0 plus tsx and `scripts/dev-cli.ts` for normal saved authentication, browser or logs; not the package-manager-invoking shell wrapper. No5173/5183, package manager, SQL, admin/secret/config-value inspection, provider/email, Hatchet/worker/queue, harness SDK, source capture/fix, commit/reset or new fixtures.

Private evidence directory **`/tmp/juno-realapp13/`**, mode0700; CLI stdout **and stderr** redirected to0600 files from creation before parsing. Helpers publish only bounded status/count/boolean/hash summaries. All evidence/helper files were checked0600 at final audit. Installed Playwright attached to the CLI-owned existing browser; no new browser stack/context. CDP CLI output stayed private; no endpoint/auth/cookie/header/identity/body/query output was published. Captured owner C identity-bearing data remains private. Actor changes used normal saved dev login, not manual auth files. The stale test used a second tab in that same browser/context, then closed it.

Mutation scope was exclusively conversation B:
`/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
Foreign F was read-only:
`/o/demdis/admin/conversations/round2-unassigned-control-disposable`.

- **A** `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669`: active, unanswered, original step2.
- **Bcard** `b0040e72-b9dc-43a0-9b57-e70f2aa3f356`: active, unanswered, original step3.
- **C** `1232556a-b896-4923-a927-65bd366c51c2`: intentionally archived, two immutable answers.

Baseline full inventory and full A/Bcard/C canonical payloads were saved privately, including IDs, config/options/required/schema identity, placement, timestamps/revision and all exposed authored-content fields. No separate language/translation control was invented: these standard single-select editors expose `prompt` and serialized existing options, not an AI/content-language workflow. The complete config objects, not only displayed text, were compared after restoration.

## Fresh cases

| Case | Expected | Actual | Result |
| --- | --- | --- | --- |
|13-01 Owner inventory/navigation|Canonical Special cards accessible; no standalone Answers nav; active/history separated.|Fresh document/data200, English; A/Bcard active at steps2/3, C in archive history. No Answers navigation link.|PASS|
|13-02 A inventory → detail → editor|Row title leads to canonical detail, not only editor; authorized zero-result graph is distinct from missing results.|Actual mounted row-link click reached `/flow/A`; editor initially collapsed and explicitly openable; Remove form present. Canonical document/data200, summary object with response0/answered0/blank0/options presentation and answers[], not null. No Analysis prerequisite.|PASS|
|13-03 Bcard inventory → detail → editor|Same canonical result/edit boundary for the other editable fixture.|Actual Bcard row-link click reached `/flow/Bcard`, fresh document/data200; active optional single-select, zero-result summary and answers[], manager editor/removal available. Earlier direct detail baseline independently captured step3/config.|PASS|
|13-04 C archived retained history|Archived detail retains original graph and immutable answer rows but no mutation UI.|Fresh owner document/data200 and reloads: archived, First2/Second0/blank0, two original answers, original config/content/position retained; zero details editors and zero forms. Final summary and complete answer objects exactly equal entry.|PASS|
|13-05 Legacy destinations|Old Answers list and existing per-card URLs lead to retained canonical destinations without another result surface.|List plus A/Bcard/C tested using ordinary same-origin browser fetch with `redirect:'manual'` and followed document fetch. Browser manual responses are opaque redirects/status0, **not HTTP0 server failures and not directly observable303**. Unified exact-path server events confirm303; followed document200 and correct `/flow` or `/flow/card` destination for all four. No legacy answer-data dump.|PASS|
|13-06 Standard reversible display edit|A nonstructural edit persists on server/reload and exact original content/config restores.|Normal editor appended fixed suffix `[QA13 reversible display marker]` to original prompt. Actual native POST303; fresh canonical reload matched exact suffix, options unchanged. Normal editor restored original prompt with POST303. Final entire config/options/placement/schema identity equal baseline; no AI, locale or structural edit.|PASS|
|13-07 Actual two-card ordering and restoration|Supported editor placement controls change persisted relative order and then restore both originals.|Only existing fixed-step UI used: A2→4, Bcard3→2, A4→3. Three actual native POST303s; fresh inventory document/data200 showed **Bcard step2 before A step3**, canonical order reversed. Restored using Bcard2→4, A3→2, Bcard4→3, three native POST303s. Fresh final canonical data restored A2/Bcard3, both active/unanswered. This is server persistence, not DOM rearrangement.|PASS|
|13-08 Occupied-step inline validation|Normal valid editor cannot place A at Bcard's occupied step3.|Mounted normal A editor submitted step3 via Save changes; actual native HTTP409 with occupied-step message. Canonical A stayed step2; Bcard stayed step3. No synthetic payload/revision or mutation success claimed.|PASS|
|13-09 Legitimate two-tab stale guard|A second real editor with old revision is refused after the first normal save.|Two mounted owner editors; first normal unchanged-field Save returned native303, second otherwise-valid old form returned native409 with `This card changed in another tab. Refresh and try again.` Complete requests/responses private. No guessed revision or malformed400 substitute.|PASS|
|13-10 Scoped viewer read/privacy|Normal conversation VIEWER grant permits own A/C reads but not identities/edit/removal/movement.|Owner Access UI granted only VIEWER to known Round2 Scoped QA participant. After legitimate dev login, A and C document/data200; canManageFlow=false, summary=null, answers=null; zero editors/forms. Current source gates **both canonical summary and answer list on participantData:read**: viewer may read this conversation/report but does not receive canonical identity-bearing results merely through report-read permission. C aggregates intentionally absent here, not a failed expected First2 render. Offline comparison found no owner-response identity tokens in viewer C payload (boolean-only result); no response identities published.|PASS|
|13-11 Valid backend mutation and foreign-scope denial|Viewer must fail authorization, not malformed-input/CSRF validation; existing foreign scope inaccessible.|Replayed complete successful owner UI A form POST using current viewer browser same-origin fetch and allowlisted noncredential form headers only. Original baseline fields/options/placement, no-op semantic content; historical revision deliberately unchanged. HTTP403, exact conversation permission message, not CSRF,400 or stale409. Action/repository require flow:manage before parsing/writing. Foreign **existing F conversation** `/flow/A` GET403: known real A deliberately crossed into F, not a claim that A belongs to F or that F has an independently inventoried card. GET cannot be a POST-CSRF refusal. No archive request replayed.|PASS|
|13-12 Final preservation/release|Restore content/order/grants/actor/English; retain intended active/archive/history state.|All eight canonical entry/exit reads HTTP200. Seven payloads deep-equal; inventory differs only A/Bcard updatedAt fields. A/Bcard complete card objects equal except updatedAt; C complete card object/summary/answers exact. Access final and separate final recheck show scoped-grants0. Owner auth verified; English; browser finally CLOSED; Root liveness200. Details below.|PASS|

## Exact transport and correlation

Card saves and conflicts above are **native HTML form actions**: successful303 redirects and real409/403 responses, not enhanced HTTP200 serialized success/failure labels. Access grant/revoke use the app's existing remote-function UI; grant transport200 is not alone proof of success—the viewer's actual authorized reads and final zero-grant UI supply state proof. The revoke continuation helper failed after the UI operation; do not invent a captured revoke envelope/status. Final Access and independent final recheck both explicitly show0 grants/no Revoke control.

Safe request IDs from normal unified logs, exact local path/method/time correlation:

| Operation | HTTP | Request ID |
| --- | --- | --- |
| A marker save |303|`7ae7a336-0ab4-4cea-a6f8-b8da908e0ae2`|
| A prompt restoration |303|`cf15ed6d-ad49-40b8-a6ab-6f748b149b8b`|
| Occupied-step UI rejection |409|`33852d59-5da2-4ae7-843b-0568d2b64afe`|
| Swap A→4 |303|`55e965a2-d3dd-44a1-bcf9-707ad73db7f3`|
| Swap Bcard→2 |303|`eb044c94-65f5-4a19-bc32-66594630b505`|
| Swap A→3 |303|`f161f10b-5391-4d65-af0b-4a1b2aef5d26`|
| Restore Bcard→4 |303|`fb8aef73-a871-4947-8a1b-65a002db7183`|
| Restore A→2 |303|`ef850820-c432-4055-a81e-b8bee465c622`|
| Restore Bcard→3 |303|`9b5547a3-0d50-4019-9c1a-88b019465349`|
| First two-tab normal Save |303|`0a67e6aa-71ac-4f68-a340-e0a952998724`|
| Second stale editor |409|`f1988c8a-6bf6-47ec-ae6b-cae74b73201a`|
| Viewer valid no-op form denial |403|`bbd11695-7264-4df5-ab05-d949282b0d7a`|
| Foreign F crossed-card detail |403|`b91a3fa2-67ce-45ac-b573-560e195f7718`|
| Legacy list representative |303|`a246262f-62ac-4869-8f69-2a9ebf958add`|
| Legacy A representative |303|`ca0fbb37-48d9-4e4d-9950-5cb28078395d`|
| Legacy C representative |303|`ecc97d9c-17f3-4ba2-8d66-5c3c0542c6fb`|
| Legacy Bcard representative |303|`de9f7e66-bd1b-4c0e-a886-b7ae129fb0a3`|

Final CLI log capture has346 records, below1000 cap; filtering capturedAt to **01:22:45–01:36:40 UTC** gives **183 records:145 server/38 client/0 runtime**, zero observed warn/error/fatal and zero observed HTTP500+. Bounded only, not a global warning-free claim. No natural500 or failing-stack/HMR diagnosis arose.

## Restoration and retained durable effects

Private full baselines: `inventory-baseline.out/.decoded.json`, `a-baseline2.out/.decoded.json`, `b-baseline.out/.decoded.json`, `c-baseline.out/.decoded.json` under `/tmp/juno-realapp13/`. Full canonical baseline-card SHA256s (JSON serialization including original revision):

- A: `fffc7d283fc5d16f7758f1b58c7f97a0c2bfea3a0ca7336b928408f72e4b33cf`
- Bcard: `34fd2532858a7d23da7862735667b320017e1a8eb14babb6a334bce331306f23`
- C: `d5b87d4d814a835c930e35bc008bb35b30d6f2c4a4962dd306e79ebadcbafbad`

Final `a-final`, `b-final`, `c-final`, `before/after`, per-read diff artifacts and `final-summary.json` prove:

- A **step2**, Bcard **step3**, both **ACTIVE/unanswered**, full config and schema/option identity exact. Marker removed. No more fixtures were needed/created. Intentionally retained active until final QA cleanup, **not archived/deleted**.
- C **ARCHIVED**, exact original config/content/position and two answers, **First2/Second0/blank0**; never unarchived/edited/deleted and no answer/content/option mutation.
- **103 conversations/13 members**, complete member list unchanged; original Round2 Scoped participant membership/Active ambassador assignment retained, new QA participant/platform roles unchanged. No app-role/membership/assignment mutation.
- All **six opinions** exact: **2 Published /3 Denied /1 Draft** (stored rejected=Denied), existing votes/history/settings/language configuration unchanged in full canonical comparisons. No participant route/vote/answer/consent or lifecycle action.
- Normal temporary VIEWER grant removed; separate final Access reload **grants0**. Saved owner **themis_user_1**, actual document **English**. Auth status text is **not byte-identical** after legitimate actor switches/new dev sessions; owner identity verification and unchanged canonical current-user/membership data establish restoration, not token/session equality.
- **Nine card Save303s** total (including first stale-test Save), two native409 guards, one viewer403. UpdatedAt/revisions and ordinary card/access/development-session audit history are legitimately retained; no attempt to erase them and **no globally unchanged DB or exact SQL event-count certification**.
- Existing Root5184 server left UP; final liveness200. Browser reopened once read-only after initial closure to finish Bcard row/legacy/final Access checks, then **finally CLOSED**. All normal Root browser/auth/CLI/source/doc leases **RELEASED**. No continuing writer or ticket14 authority implied.

## Helper limitations and historical separation

Initial CLI-only clicks/fills could report completion before navigation/submission was established; early inventory/detail captures and ordering attempts were **not** counted as accepted ordering or row-click proof. Unified logs show no accepted ordering POSTs from those attempts. Switched to installed Playwright attached to the **same CLI browser**, explicit visible/open assertions and actual response/URL waits; all counted cases use those fresh results. No fixed sleep, new context/stack, payload position manufacture or source workaround. A few offline decoders/audit helpers failed closed while interpreting flattened data/log timestamps/missing revoke artifact; corrected private parsing, no application500 attributed. Revoke helper failure disclosed above; its exact failing internal stage/cause is not established. Final independent zero-grant UI is the restoration proof.

Browser manual-fetch opaque redirects return status0; actual303 comes from correlated server logs, not fabricated browser status/header claims. No secret, identity-bearing body, raw CLI response, capability URL or helper exception text was exposed in the report.

Historical active-answered structural safeguards remain **round6 evidence**, not freshly proven by archived C. Fresh accepted archive/delete transition was deliberately **not executed**; round7 remains the accepted soft-archive/history transition, while13 freshly verifies retained read-only history. Round8's absent-active-pair blocker is superseded narrowly by the authorized existing A/Bcard fixtures and actual swap/collision/restoration here. No new active answered responses/history were manufactured to inflate coverage.

Historical reports, unchanged:
- `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/ui-runtime-verification-round6.md`
- `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/ui-runtime-card-archive-round7.md`
- `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/ui-runtime-card-ordering-round8.md`

06 READY-report,07 run→inspect→save,08 genuine overlap/populated drilldown and09–12 dependencies remain unchanged. OneShot/new-dataset proposals remain **UNANSWERED**; task notifications are not approval. No fresh full-suite/build/native-language certification or new editor/automatic translation policy. No user-facing source/copy change; no translate/source workflow was invoked for this documentation-only handoff.
