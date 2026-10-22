# Independent actual UI runtime verification — round 6

2026-10-18, approximately **15:52–16:04 UTC**, normal application at **http://localhost:5184**. **PARTIAL PASS: targeted gaps narrowed, not full acceptance of 13/14/19.** No application source fixes or commits.

## Safety, method and ownership

Read AGENTS, development/frontend/logging guidance, browser-automation skill, acceptance audit, runtime rounds 1–5, applicable tickets 13/14/19, access-control and conversation-administration guidance. Traced the actual card editor/actions, moderation controls/remote/repository transition, and Access UI. Source inspection was not substituted for runtime execution.

Every project CLI operation used the existing executable directly:

```sh
PATH="/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin:$PWD/node_modules/.bin:$PATH" \
JUNO_URL=http://localhost:5184 \
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --import tsx scripts/dev-cli.ts …
```

Attached installed Playwright to the same worktree-scoped CLI browser using the CLI-returned endpoint held only in memory. No cookie/auth-file/token/credential-header/browser-endpoint output or copying. Replay captures retain only body, method, local routing and explicitly allowlisted noncredential content/routing headers. Replay uses **the current actor's authenticated request context**, never owner authentication headers. No second independent browser launcher was used.

No SQL/domain-query shortcuts, migration, seed/reset, fabricated grant/result/progress, new content, provider/email/invitation action, worker/queue startup, dependency installation/package-manager wrapper, build/full/E2E run, generated-source change, or commit. No contact with 5173/5183. Durable changes were normal UI saves/placement edits on existing review fixtures and normal Access grant transitions on the already accepted Runtime-2 member. Denied structural/permission probes and terminal moderation conflicts made no accepted content changes. No existing history was deleted or reset.

**Final:** saved CLI identity **themis_user_1**, document **English**, original scoped-grant count **0**, original logical fixture values restored, browser **CLOSED**, sole saved CLI/auth/Root5184 browser ownership **RELEASED**. Existing organization participant role and ambassador assignment were not changed. Existing unaccepted invitation records were not touched.

## Existing records used

All bases are in `demdis`:

- **B:** `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
- **R:** `/o/demdis/admin/conversations/ui-runtime-round3-2026-10-18`.
- **F:** `/o/demdis/admin/conversations/round2-unassigned-control-disposable` — existing foreign/unassigned control, read-only probes only.
- B answered single-select card **C:** `1232556a-b896-4923-a927-65bd366c51c2`.
- R information card: `69d9cb6b-e508-475d-bb0f-62e966b31801`.
- B rejected opinion #2: `ca4f6833-6521-4813-b7aa-62cb1da75fbf`; R rejected opinion #1: `4d89c3fc-390a-4beb-a99e-1b55856f8716`.
- Existing Runtime-2 accepted account **Round2 Scoped Verification**, user ID `E4Qpv9b2cfk3BopRDgl8L8nD8wEdyPdZ`. No new signup, consent bypass or invitation was performed.

C already had **two real answers**, both First: owner plus anonymous participant. Neither was created by this pass. B's three opinions were already Published/Rejected/Rejected; R's sole opinion was Rejected; F had none. These terminal states materially limit fresh moderation/live-vote testing below.

## Results by requested case

| Case | Actual result and boundary |
| --- | --- |
| 13 — ordering/placement preservation | **PASS, existing single positioned card.** Saved C at step 3 through normal editor, checked Voting order and reloaded editor value, then restored step 1 and checked again. Options, question and both recorded answers retained. This is not a multiple-card relative-order/collision matrix. |
| 13 — answered-card structural locks | **PASS.** Actual answered editor exposed readonly options/disabled structural controls and lock guidance. Submitted current valid form with only First's option label changed to a test string. Actual server rejected it: HTTP 200 enhanced action envelope **failure/400**, answered-lock message. Reload retained exact original option values/labels and both answers. No title/question lock was inferred; presentation wording and placement remain allowed by the implemented contract. |
| 13 — valid stale submission | **PASS.** Two real mounted owner editors held the same revision. First saved changed placement through UI; second submitted its otherwise valid unchanged form through UI. Real native response **409**, `This card changed in another tab. Refresh and try again.` No malformed-body substitute. |
| 13 — canonical/legacy after mutations | **PASS.** B `/answers` ended at `/flow`; B `/answers/C` ended at `/flow/C`. Canonical answered detail still had graph, two recorded answers and permitted editor. |
| 13 — authorized accepted archive/remove/history | **UNVERIFIED.** Actual Remove confirmation was opened and **cancelled**, with zero archive POSTs. It says existing responses will be preserved. There is no normal restore/unarchive action in the inspected existing UI/actions; accepting removal of the only existing owned card would not meet the requested final restored logical fixture state. Did not create a replacement, rewrite status, delete old history or claim cancellation proves successful archive/history. Both existing cards remain active. |
| 14 — real list localized rejection prefix | **PASS EN/SK.** Exact existing #2 row shows **Other:** / **Iný:**, not raw platform `OTHER:`; original opinion and full authored custom reason remain English and unchanged. Other existing rejected row agrees. |
| 14 — existing detail/reload/history presentation | **PASS, preservation only.** Revisited/reloaded exact #2 detail in both locales: original opinion, reason, human reviewer, existing Agree count and separate historical advisory AI assessment retained. Final English text exactly matched the pre-permission-probe capture. This is not a newly appended immutable ledger proof. |
| 14 — deliberate geometry | **PASS for sampled real data and explicitly fixture-only stress**, EN/SK at **4096×2304**, **1440×900**, **390×844**; details below. |
| 14 — literal authored `OTHER` | **Fixture-only preservation, not live persistence acceptance.** Existing live reasons do not contain that literal. DOM-only stress inserted repeated literal `OTHER` alongside existing authored reason; it remained literal while platform prefix was localized. No persistent authored-OTHER record was created and no database translation claim follows. |
| 14 — successful direct list AND detail moderation → other view/history | **UNVERIFIED this pass.** No pending opinion exists in the earlier owned fixtures. Current controls only submit draft transitions; terminal opinions cannot be reviewed again through normal UI. No manufactured draft reset or success state. Previous Runtime-2/3 accepted transitions remain their own evidence. |
| 14 — same-mounted participant invalidation / late valid vote | **UNVERIFIED.** No safe eligible pending owned opinion remained for an actual before/after moderation race. Did not submit a vote, add an answer, fabricate a stale card or equate a fresh participant session with mounted eligibility removal. |
| 19 — owner assignment / read-only own scope | **PASS.** Normal Access search/Set access assigned existing accepted member viewer, then moderator. Each actor saw own B scope and scoped discovery; existing R and F were inaccessible. Observer own card had no respondent identities, answer table or editor. Original grant absence restored through Revoke, including final reload. |
| 19 — valid settings/content mutation denial | **PASS for the exercised existing settings/card commands.** Successful owner normal UI settings requests (HTTP 200/action success) and normal UI card saves (native 303) supplied actual wellformed bodies for B and R. Observer and scoped moderator each replayed the four requests with current actor cookies only: **eight real HTTP 403s**, not malformed 400s or owner-auth contamination. Canonical settings/options/answers remained unchanged. |
| 19 — foreign conversation reads | **PASS sampled.** Each role's authenticated GETs to R overview, R settings, R actual card detail and F overview returned **403**. Existing records, not guessed nonexistent slugs; eight actual forbidden GETs. |
| 19 — valid moderation permission boundary | **PASS bounded to terminal-record payloads.** Actual installed app remote client serialized valid existing moderation input; owner reached **serialized 409 already reviewed**, not validation 400. Observer own/foreign and moderator foreign replays returned **serialized 403**; moderator own reached **serialized 409**, demonstrating permission to reach canonical state guard. All these remote transport responses are **HTTP 200/type error**, not HTTP 403/409. No accepted transition or appended event resulted. |
| 19 — successful scoped moderator fresh moderation / successful owner UI moderation baseline | **UNVERIFIED newly.** The terminal owner command was an explicit app-client invocation, **not normal UI success**; it must not be relabeled as the requested successful owner moderation baseline. Successful normal UI baselines exist for settings/content only. Runtime 2 still independently proves prior scoped moderation success; this pass does not repeat it with a new pending opinion. |
| 19 — outsider consent/design / broader rights | **Not retested or inferred.** Safe prior two-step consent remains evidence; combined-email versus two-step is still a product decision. No org role, analysis/export/report-creation right or email lifecycle conclusion. |

**Overall:** no newly reproduced application defect in the exercised paths. Still **partial**, principally accepted archive/history, new list/detail successful moderation, fresh scoped moderation success and mounted eligibility/late-vote proof. No all-23 acceptance, current full-suite certification or executed PG-ledger certification.

## Card evidence and actual request IDs

`owner-results.json` records successful UI settings/card baselines, two-editor stale result, structural rejection, placement checks and legacy final paths. `stale-editor.png` and `final-answered-card.png` show actual app states.

Representative server IDs (complete events in `final-server.jsonl`):

- Stale native C submission **409**: `9ef44926-cee6-4f36-b10a-c328b0e8956a` (earlier real stale attempt also `76021b5d-8187-49b7-bddc-d488586c05ca`).
- C successful placement-related UI saves: `b75a90e7-10c1-4889-a89a-6051b4b2a4b9`, `d1c85b23-9c1a-4b85-84f1-ba27088fce9f`, `0dc20492-64b2-40f2-897e-688d7ef66d8e`.
- Observer own B settings/card POST denial: `1cf94b52-08f4-4a1e-84e1-f5358841f4a1`, `aeac06b7-e4d8-4871-afaa-fdefe65dea5b`.
- Scoped moderator foreign R settings/card POST denial: `1fda48c5-a37b-4b7f-9475-87c747a62e5d`, `3a9bc923-bccb-4174-b9ae-163d49695e55`.

Owner normal UI baselines were captured before switching identities. Content replays retain a wellformed historical revision; expected rejection is permission 403, not stale 409. This demonstrates authorization ordering, not a successful mutation under an otherwise fresh current revision. No forbidden payload was accepted. Replays are existing complete commands, not hand-built empty forms.

For moderation, `moderation-terminal-payloads.json` contains the actual app-client-serialized noncredential payloads, and `moderation-boundary-results.json` retains exact response envelopes. The initial command uses the existing rejected reason unchanged. Owner and moderator own response is `This statement was already reviewed.`; observer/foreign response is `You do not have permission to access this conversation.` The normal remote implementation and repository require permission before the draft-only state guard. This is useful valid-schema permission evidence but **does not supply a successful draft transition**. Remote replay events are logged as parent path `/`, HTTP 200, rather than as their serialized permission/conflict statuses; raw structured logs are retained without inventing command request IDs from ambiguous parent paths.

## Deliberate geometry, not provider-result fabrication

`layout-results.json` and `final-checks.json` contain **12 geometry configurations**: two locales × three sizes × real/fixture-only. Existing stored AI labels include “AI assessed: review suggested” / “AI vyhodnotila: odporúčaná kontrola” and “Unclear or too long” / “Nejasné alebo príliš dlhé”. No AI call was made to produce a longer verdict.

- Real rows contain existing authored opinion bodies/custom reasons and stored advisory assessments.
- Fixture-only stress **repeats those exact rendered labels, body and reason**, adding literal `OTHER` to the DOM-only reason. No backend request persists stress text; reload discards it. No synthetic AI assessment/provider success or authored-translation result is claimed.
- At 4096 and 1440, document scroll width equals viewport width; status badges wrap within status cells and remain separate from date geometry.
- At 390, document width remains **390**, table is **1024px** inside a **356px** local scroll container. Actual scroll-to-right reaches **scrollLeft 668** and reveals status/date columns in both locales. `real-{en,sk}-390-right.png` records the far side rather than presenting clipped initial cells as fully visible.
- Assertions for every row/configuration check status-cell content width, badge boundaries/scroll width, and dates starting at or after the status-column boundary. All passed. Real and stress screenshots retained at every requested size; representative Slovak 1440 and narrow fixture images were independently inspected.

**Limits:** no pending moderation form/actions are present in these terminal live rows, so this does not independently prove the long custom-denial input/button geometry. Stress reason lengths are DOM fixtures, not actual stored long comments; real stored comments and exact original text were separately checked. No exhaustive six-locale/a11y/screen-reader certification.

## Why no new opinion was manufactured

Inspected normal admin statement creation: it schedules `assessAndStoreStatementModeration` through the advisory moderation service after persistence. The user prohibited creating content if backend might invoke a provider. Did not infer provider safety merely from development mode, inspect secrets, alter service injection, start a mock provider or reset a terminal opinion to draft. Hence the missing successful list/detail/fresh scoped moderation and mounted eligibility cases remain **unverified**, not failed product behavior and not substituted with source/SSR/unit assertions.

Likewise, an accepted archive has no normal UI reverse action in the existing inspected flow routes. Cancellation preserves the stronger explicit final restoration boundary. An accepted archive/history test needs an explicitly retain-as-archived disposable target/exception or a separately authorized normal restoration path; no direct SQL or replacement-content workaround was used.

## Runtime/logs and helper failures

Bounded CLI capture **2026-10-18T15:52:00Z–16:04:33Z**:

- **237 server events; zero HTTP >=500**. Status counts: 200=207, 303=12, 403=16, 409=2. These are request counts, not passing-test counts; remote serialized errors travel inside HTTP 200.
- **459 runtime warning-level records/lines**, including `ownership_invalid_binding` and `derived_inert`; not a warning-free runtime. **Zero HMR-matching records** in this capture. Full structured runtime output retained.
- **113 client records, zero warn/error-level client records**.
- No new natural SSR 500 appeared; `server-500-full-structured.json` is honestly empty. Consequently no fresh failing path/request ID/stack exists to classify. **All three historical `null.function` SSR causes remain unclassified/unresolved.** Successful later requests do not explain them.

Verification helper problems were not counted as app bugs or additional passes: an early native pre-hydration settings success returned HTML when helper expected JSON; an overly broad revision locator matched two hidden inputs; a browser-fetch diagnostic incorrectly called native `Response.status` as a function; a locale attempt ran at narrow width with account menu hidden; a resource-timing-based module lookup timed out; initial remote check incorrectly expected HTTP 409 instead of HTTP 200/serialized 409. Corrected helpers/reliable fresh snapshots were used for the stated evidence. Earlier attempts made some additional ordinary UI saves/placement revisions; all canonical values were reloaded/restored at end. `owner-results.json` retains its final narrow-locale helper timeout; independent completed `layout-results.json`, `final-checks.json` and `restoration.json` establish the finished geometry/restoration claims. No error was silently changed into a passing full run.

## Restoration and evidence

Ignored evidence root: **`.dev/verification-2026-10-18-round6/`**, confirmed by `git check-ignore`.

- `common.cjs`, `inspect.cjs`, `owner.cjs`, `layout.cjs`, `authz.cjs`, `moderation-boundary.cjs`, `final-checks.cjs`, `restore-and-capture.cjs`: exact bounded methods.
- `initial-inspection.json`, `owner-results.json`, `baselines.json`, `authorization-results.json`, `moderation-boundary-results.json`, `moderation-terminal-payloads.json`, `layout-results.json`, `final-checks.json`, `restoration.json`.
- `real-{en,sk}-{4096,1440,390}.png`, `fixture-only-{en,sk}-{4096,1440,390}.png`, rightmost narrow captures, observer/moderator overview/card/discovery captures, final detail/card and stale-editor captures.
- `final-{server,runtime,client}.jsonl`, `request-ids.json`, `hmr-context.json`, `server-500-full-structured.json`, `log-summary.json`, `final-auth-status.txt`, `browser-closed.txt`.

Final canonical values:

- B title `UI verification canonical final`; description `Round2 no-JavaScript progressive POST`; opened state unchanged; no cover upload.
- C question `Disposable canonical question edited`; exact First/Second option values/labels retained; fixed **step 1**, active, **two original answers** retained.
- R title `UI runtime round3 2026-10-18`; description `Round3 final no-JavaScript verified native POST`; original draft unchanged. Its information card remains active, step 1, authored title/body unchanged.
- Existing opinion wording, rejection comments, vote summaries, reviewer/history presentation unchanged. No newly accepted moderation or new opinion/card/participant response.
- Temporary viewer/moderator grants removed through normal Revoke; final Access reload has **0** scoped grants. Original participant organization role/ambassador assignment untouched.
- Actual final owner Account document **lang=en**; live CLI status confirms **themis_user_1**; CLI close returned **Browser closed**. **Ownership RELEASED.**

The separately authored 18-case PG history specification remains **AUTHORED, NOT SQL-EXECUTED** by this pass; immutable typed-ledger behavior is not certified here. The separate private native about:blank smoke remains **FAILED startup / residual OS state UNKNOWN** (including the previously reported inaccessible OS entries). This normal Root auth browser was disjoint. No inspection, kill, retry, profile reuse or cleanup of that native attempt was performed; this browser close does **not** resolve its OS unknown.

## Append-only cross-reference qualification — later native audit disposition

The preceding native footnote quotes the older **OS UNKNOWN** audit disposition; the runtime
observations above are unchanged. The separate [2f follow-up at 15:54:21Z](full-unit-native-startup-audit.md#authorized-read-only-follow-up-bounded-candidate-classification)
supersedes that older unknown **only for bounded observation-time candidate absence** under its
documented new-child/birth-time, installation-tree and UID assumptions. It found zero resolved
pinned-tree processes and excluded all ten unavailable-path entries by pre-attempt birth
(9 BSD + 1 ps), with zero unclassified and zero setuid/setgid helpers; launcher 82172 absent.
It does not recover original API/native-close/all-socket latches or diagnose the lost primary
cause. **The original smoke remains FAIL**, no Native PASS/global OS closure or retry authority.
This is a cross-reference qualification, not a new runtime observation or a Root-browser cleanup claim.

