# REALAPP14 — actual metadata/privacy/layout postfix

**LATEST FOCUSED RETEST: 7 PASS / 0 FAIL / 0 BLOCKED — bounded functional runtime PASS; parent acceptance pending independent review.**
Actual Root5184 only. Scoped moderator metadata now matches owner; four real EN/SK desktop
geometry/keyboard configurations pass; viewer redaction and captured valid-command permission403 pass.
No further moderation or fixture creation. See the latest focused appendix for exact scope,
request correlation, output-safety deviations and lower-layer limits. No full-suite/history-ledger sign-off.
Final O-draft remains **Denied**, long209-character QA opinion remains **Draft**;
**7 = 2 Published / 4 Denied / 1 Draft**. All seven exposed opinion objects equal current entry.
Previous **3 PASS / 1 FAIL / 2 BLOCKED** postfix and original **0 PASS / 1 FAIL / 3 BLOCKED**
remain historical, separate and nonadditive below. The earlier scoped-read failure is resolved by
fresh canonical reads, not by repeating approval/denial.

## Original preflight run — historical

**ORIGINAL: 0 PASS / 1 FAIL / 3 BLOCKED — source/product transition mismatch reproduced; not acceptance.**
Actual normal Root application, **http://localhost:5184 only**, 2026-10-19. Sole normal QA owner;
no other agents, source fixes, commits, package managers, SQL, providers, workers or harness work.
Per the explicit stop-on-source-bug instruction, execution stopped before consuming the retained draft.
**No fresh moderation was submitted. QA05-C remains Draft, not Published.** No15 started.

## Preflight and stop decision

Read project AGENTS and development/frontend/access/conversation-administration/logging guidance,
browser-automation skill, full ticket14, canonical matrix and13/05 canonical reports. Parent acceptance
of13's bounded12/0/0 was reflected in13's report preface and matrix; no13 cases were repeated here.
Historical round6 active-answered safeguards and round7 accepted archive remain **HISTORICAL**, not
new14 PASS. No all-23/full-suite/build or translation-quality acceptance is implied.

The requested sequence is list Confirm → canonical Published detail → detail Deny with a long custom
reason → canonical Denied list → detail reapproval if supported. Read-only source preflight found
that the **first post-publication Deny is unsupported**, not merely that reapproval is unsupported:

- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-moderation-controls.svelte`
  renders Confirm/Deny only when `canModerate && status === 'draft'`.
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`
  also mounts its moderation controls only for Draft.
- `.../statements/moderation.remote.ts` delegates to `statement-moderation.server.ts`;
  that server resolves trusted organization/conversation, requires scoped `statement:moderate`, and
  delegates transition/history ownership to the request-bound organization repository. There is no
  alternate route-authorized moderation path to use here.
- `src/lib/server/repositories/organizations.ts`, `moderateStatement`, independently requires scoped
  permission **before mutation**, selects only Draft, and conditions the typed event insert and update
  on unchanged Draft/revision. A terminal row returns undefined; the remote maps that to409. This is
  source evidence, **not a freshly executed409**.
- The product specification `docs/conversation-administration.md`, Statement moderation, explicitly
  includes **published → denied**. Thus this is a source/product discrepancy, not permission to
  invent a transition, reset to Draft, mutate another opinion, or bypass the owning repository.

The ordinary owner canonical detail of **existing QA05-B Published** was sufficient for a read-only
repro. This opinion was not moderated or edited. Actual document200 and independently fetched
canonical data200 both establish that it is Published; canonical `canModerate:true`, actual English
DOM, **Deny buttons0 / Confirm buttons0 / main textareas0**. The shared controls/repository explain
why consuming QA05-C would leave the requested next detail action unavailable. Stopped here rather
than knowingly consuming the one retained Draft and then manufacturing a second case.

## Bounded cases

| Case | Expected | Actual | Result |
| --- | --- | --- | --- |
|14-01 Published detail moderation preflight|An authorized moderator can deny a published opinion, as specified, without editing its wording.|Existing QA05-B canonical Published document/data200; `canModerate:true`; no Deny control. Both shared UI and repository restrict moderation to Draft. Read-only repro; no command submitted.|**FAIL**|
|14-02 Fresh list/detail transition and retained human history|Consume only QA05-C via normal list approval, then allowed detail denial/reapproval and cross-entrypoint reload agreement.|Stopped before the initial approval because published→denied is unavailable. No long denial reason persisted, no three-action history, no new terminal409 or successful moderation envelope claimed.|**BLOCKED —14-01**|
|14-03 Real long-content EN/SK layout and keyboard reachability|Actual long body/reason/AI status/date geometry at reproduced desktop and narrower width, normal locale UI, inner-table scrolling and focus checks.|Not executed after stop. Existing body lengths were privately inspected as lengths/hashes only:45/58/65/83/83/83 characters. No new long dummy was created; no DOM/CSS/message inflation. No geometry/screenshot/localization PASS borrowed from historical component/DOM stress.|**BLOCKED — stopped at defect**|
|14-04 Scoped moderator/viewer command boundary|Temporary B moderator then viewer; legitimate reads/no mutation controls and valid captured-request permission403, followed by revoke0.|No temporary grant or actor switch made after preflight defect. No safe fresh successful moderation request captured, no viewer replay sent, no403/CSRF/stale substitute asserted. Historical05/13 denial evidence is not a fresh14 case.|**BLOCKED — stopped at defect**|

Preservation and cleanup below are controls, **not extra functional PASS cases**. A missing action on
Published does not negate the historical successful Draft list/detail implementation evidence; it
prevents the specifically requested fresh sequence and exposes the documented transition mismatch.
No unsupported request was forced. Parent/source owner must decide the mismatch before further14.

## Provider safety and intentionally unexecuted boundaries

Read the source resolver: `resolveStatementModerationProvider` selects the existing mock when
`options.dev === true && env.DEV_ROUTES_ENABLED === 'true'` **before** reading Typesafe configuration.
This is unchanged source evidence, not a fresh provider/runtime proof. Because creation was stopped,
no `/__dev/mail` request, config/key inspection, creation, assessment retry or provider call was needed.
The authorized optional long fixture remains **NOT CREATED**. No Add/Generate/translation action used.
No claim that setup would prove a real AI pipeline or external assessment quality.

Only source append/conditional-batch intent was inspected. The separate **18 PostgreSQL moderation
history specifications remain UNEXECUTED here**; no SQL atomicity/append-only/fault-injection proof
is inferred from canonical latest-status data. No new history UI was invented. Same-mounted late
vote/receipt replay would require participant vote interaction and is **DEFERRED / NOT AUTHORIZED**
in14. Historical48 replay tests are not current mounted or SQL evidence. Six-participant/36-vote
OneShot approval remains **UNANSWERED**; no notification was treated as consent.

## Preserved fixtures and exact current baseline for15→23

B only: `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
All eight application canonical payloads captured at entry deep-equal13's final eight. All eight final
payloads returned200 and deep-equal this entry, including complete membership/roles, settings,
conversation inventory, opinions, flow inventory and archived-answer context. This is a bounded
application read comparison, not an all-database/SQL claim. No feature POST under B occurred in the
bounded log window.

**Opinion total remains6: 2 Published /3 Denied /1 Draft. All six full exposed opinion payloads are
unchanged**, stronger than the required other-five preservation because no14 moderation occurred.

| Retained technical QA alias | Trusted statement ID | Actual final state / use |
| --- | --- | --- |
| **O-draft = QA05-C opinion** | `773445dc-595b-4ef5-ab2c-d40d0c644ab3` | **Draft**, still available for a parent-authorized14 retest; not confused with archived Card C |
| QA05-B, read-only Published repro | `3ed9f7d8-2684-45b8-97b7-6d2d354bf149` | Published, completely unchanged |
| QA05-A | `1c9f9c72-fc94-42cd-84fb-e96c58d46c56` | Denied (`rejected` storage), existing reason/metadata unchanged |
| Optional QA14 long fixture | **None — not created** | No seventh opinion, no long-fixture ID/body/hash to hand off |

The exact O-draft baseline status is **Draft**, not the intended Published outcome. Existing assessment,
wording, model/source and all decision/history fields remain unchanged. No rollback or deletion of
existing durable moderation history attempted. Body lengths/hashes are private evidence, not raw text.

- **103 conversations /13 members**, established13 baseline retained by the full canonical comparisons;
  final member count13 independently extracted. Complete members/roles unchanged.
- Round2 Scoped remains organization participant/platform user with original **Active Amba B** assignment;
  no role/grant/assignment or participant interaction. **B scoped grants0** on actual final Access UI.
- New QA user `43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG` retains its one participant membership and platform role.
- A `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` and Bcard
  `b0040e72-b9dc-43a0-9b57-e70f2aa3f356` remain **ACTIVE/unanswered, step2/step3**, exact full configs.
- Card C `1232556a-b896-4923-a927-65bd366c51c2` remains **ARCHIVED**, original complete config and
  immutable two answers, **First2/Second0/blank0**. No card mutation or participant vote/answer/consent.
- Saved **Themis1 / English** unchanged; entry/final normal auth status byte-equal, no actor switch.
  No locale/viewport change occurred. Initial Playwright viewport override was null; nothing to restore.

## Transport, logs and private evidence

Actual repro document200 request IDs:
`2c43a0bc-f15e-4d47-920a-bdac4b87e7d1`, `e8efba65-9476-48f7-8568-a82f0e5b2b4e`.
Canonical data200 was separately captured; no matching standalone data request ID was extracted, so
none is invented. There is **no fresh moderation HTTP/envelope inner-status result** in14.
Final valid Access200: `319f089d-0e81-4e00-aaad-4715b84c5ad3`,
`2eca72c0-18bb-45a5-9bd7-f68a22149a06`, `9401b7c0-4749-4c45-8665-52dc845f4ae7`.
Final same-root `/account` liveness200: `1b0499f9-972a-4091-96c4-a37c38889b0a`.

Normal unified CLI log capture:213 records below1000 cap; filtering to this attempt gives
**32 records:28 server /4 client /0 runtime; zero observed HTTP500+, zero B feature POSTs**.
**Two warn/error-level records were404 from the helper's incorrect `/settings/access` navigation**;
actual route `/access` subsequently returned200. These are disclosed helper-route errors, not a
moderation500 or another product defect. Bounded logs, not global warning-free certification.

Private evidence **`/tmp/juno-realapp14/`**, mode0700, files0600 from creation under umask077.
Prior13 helpers audited for private permissions before reuse; fresh small helpers used installed
Node24.22.0, tsx and `scripts/dev-cli.ts` for normal saved auth/browser/logs. Installed Playwright
attached only to the CLI-owned browser; no new browser stack/context, SDK launch or native permission
changes. CDP output, canonical payloads, private identity-bearing DOM and CLI stdout/stderr remained
in private files, not published. No screenshots attached or raw bodies/identities/capability URLs printed.

Automation limitations: the first probe failed during cleanup at the incorrect Access route. Its
attached process then stayed alive until the outer180-second timeout; the wrapper emitted a Python
timeout traceback (no identity, credential, request body or endpoint values). This violated the strict
constant-only helper-output requirement and is **not claimed as clean output compliance**. Subsequent
wrapper stdout/stderr were redirected privately before parsing. Another cleanup helper attempted to
restore the unchanged null viewport override, failed closed, and was replaced by normal CLI auth
status/browser close/log capture. Neither is a domain moderation failure; the completed canonical
preservation and browser-close proofs are independent of those helper failures.

Final privacy audit all evidence files0600; normal CLI reports **Browser closed**. Root5184 **UP**,
final authenticated liveness200; **Themis1/EN/grants0**, no source or feature-data mutation. All normal
source/document/auth/CLI/browser leases **RELEASED**. Parent owns source/product disposition and any
subsequent authorized14 retest. **No15 execution.**

## Independent focused postfix — actual Root5184, 2026-10-19

**3 PASS / 1 FAIL / 2 BLOCKED, separate from original0/1/3. STOPPED on a new concrete read-boundary defect.**
No source fix, SQL, PG suite, package manager, provider startup, queue/worker, participant interaction,
analysis dataset/report/run, new membership/assignment, or resurrection/reset was performed.
The source author's23 Node cases/static checks are not these live cases; **all20 real-PG history
cases remain UNEXECUTED**. Independent source review was still pending; no review result inferred.

### Fresh bounded cases

| Case | Expected | Actual | Result |
| --- | --- | --- | --- |
|14-P01 Normal scoped List approval|Only O-draft is approved; canonical Published overrides advisory AI.|Owner granted only B MODERATOR to the existing Round2 Scoped actor, then normal saved dev login. Genuine list Confirm returned HTTP200/result; canonical detail Published, original body unchanged, advisory mock/needs-review/question assessment unchanged. No global role change.|**PASS**|
|14-P02 Genuine mounted stale Draft denial|An ordinary old Draft detail must not deny the now-Published row.|Two genuine mounted views, no DOM/request freezing or guessed precondition. The second detail naturally retained Confirm/Draft. Its ordinary required-comment Deny returned **HTTP200, SvelteKit error/status409**. Fresh canonical state remained Published. This is actual stale UI evidence, not a malformed400 or real-PG concurrency test.|**PASS**|
|14-P03 Published Detail denial and terminal state|Fresh Published detail offers Deny only; required Other reason persists; Denied is terminal.|Fresh detail Deny1/Confirm0. Normal detail denial with fixed **1,767-character** QA reason returned HTTP200/result. Fresh list/detail agree Denied; owner canonical reads independently confirm exact Other reason, reviewer and timestamp. Final detail Confirm0/Deny0. Original body hash preserved; no resurrection requested.|**PASS — owner persistence/state scope only**|
|14-P04 Scoped moderation history consistency|A conversation moderator with participant-data read permission can reread its saved reason/reviewer on both moderation surfaces.|After successful denial, scoped canonical list/detail200 show Denied, but rejectionComment/rejectionType are null; detail moderator/moderatedByUserId also null, although moderatedAt is present and layout **canReadParticipantData:true**. Owner rereads expose the exact saved reason and reviewer. This is a scoped read/redaction defect, not lost denial data.|**FAIL —14-P-D01**|
|14-P05 Real EN/SK table geometry and keyboard controls|Real long body/custom reason, recorded and narrower desktop widths; no page overflow/date collision; usable focus/actions.|Stopped immediately at14-P-D01. Long fixture and reason really persist, but **no fresh numeric geometry, viewport, screenshot, EN/SK, inner-scroll or keyboard acceptance**. No fake labels or DOM stress substituted.|**BLOCKED — stop-on-bug**|
|14-P06 Scoped viewer wellformed command403|Viewer reads/no controls and captured valid request must fail permission before stale/transition checks.|Not run after stop. No viewer downgrade or replay; owner safely revoked the temporary Moderator grant directly. Successful command captures retained privately for a later specifically authorized test; no fresh403 claimed.|**BLOCKED — stop-on-bug**|

### 14-P-D01 — reason/reviewer hidden from an authorized scoped moderator

Read-only trace: `src/lib/server/repositories/organizations.ts`, `findStatementById` and
`listStatements`, use organization-wide `authorization.has(organizationId,
{ participantData: ['read'] })` before exposing denial metadata. They do not use the conversation
permission that grants this actor scoped participant-data read. The conversation layout independently
uses `hasConversationPermission`, hence its true permission alongside null canonical metadata.
The statement-detail template depends on these returned fields. Access-control guidance explicitly
includes participant identity read in a scoped moderator grant; the product detail requires denial
reason/reviewer/time consistency. This is not justification to elevate the actor globally.

The successful denial command's canonical response also follows the same redacted read. Persistence
is established by the owner's normal canonical read after restoration: exact **Other** reason,
reviewer present and timestamp present. Scoped time was not redacted. No claim that every immutable
ledger row was displayed; the UI/read payload exposes the latest human decision, not a complete
approval-plus-denial ledger. No SQL locking/atomicity/rollback or append-only certification follows
from successful live state transitions or operational logs.

### Local-only setup and exact retained fixture delta

All8 initial normal canonical reads returned200 and deep-equal the original14 final payloads.
Existing body lengths were inspected privately first; maximum **83**. The actual shared validator
and normal creation textarea cap is **220**, so600–800 characters would be invalid. Exactly **one**
clearly identified Admin QA opinion was created through the owner's normal English form, **209
characters**, including an80-character unbroken word and a final question mark. No additional long
fixture was created despite an earlier helper selector timeout.

Source `resolveStatementModerationProvider` selects the existing mock for `dev &&
DEV_ROUTES_ENABLED === 'true'` before Typesafe configuration. The normal gated `/__dev/mail` GET
returned200/**local-only**; mailbox response stayed private. No secret/config-value inspection or
external mail/provider action. The new opinion's actual canonical assessment is **complete / mock /
needs-review / question**, matching the deterministic final-question-mark branch. Creation/assessment
is safe local fixture setup, **not real AI/provider acceptance**. Conversation remains EN-only/defaulten;
no translations or Generate action.

- **O-draft / QA05-C opinion** `773445dc-595b-4ef5-ab2c-d40d0c644ab3`:
  **Draft → Published → Denied**, final Other reason length1,767. Original body SHA256
  `ac7320ca143733d9716b7d38037f9d0542f64594a4e52b47ae42b77d84c9671e` unchanged.
- **New retained QA14 long Draft** `2045d226-a67d-4783-a818-82647aded60c`, length209,
  body SHA256 `6d8d8ab5901b4011418a15bfcabc8401b0bd92347e0ae3a713f49d12bc28272b`.
- Final **7 opinions =2 Published /4 Denied /1 Draft**, independently counted, not assumed.
  The **other five full exposed opinion objects exactly equal entry**. New body/status and original
  assessment preserved; final overview canonical pending queue contains exactly the new long Draft.
- Final8 canonical reads200. Organization summary/members completely unchanged, actual
  **103 conversations /13 members**. Flow inventory/configs exact; A/Bcard remain active/unanswered,
  original step2/3. Archived C's full config, summary and both answers exact: First2/Second0/blank0.
  Settings and ambassador payloads equal entry except the shared conversation's expected statement
  count/rejected count. Full conversation configuration unchanged after excluding those two counts.
- Complete members/roles unchanged, including the new QA participant's existing one membership;
  complete ambassador payload unchanged except those counts, preserving Round2 Scoped's original
  Active assignment. Only B scoped grant changed0→Moderator→0. No global role/member mutation.
- O-draft's exposed vote aggregate is **0** and equals its pre-action scoped canonical aggregate.
  No participant route/vote/answer/consent was used. This is not a receipt-ledger or all-votes SQL proof.
  Audit/session/assessment/submission and two human decision timestamps intentionally persist;
  **not a globally unchanged database**.

### Transport, private evidence and cleanup

Private evidence `/tmp/juno-realapp14-postfix/`: complete canonical payloads, legitimate successful
and stale request/response captures, mailbox capture, DOM text and CLI stdout/stderr. Nothing from
these identity-bearing payloads or raw request bodies is attached. Installed Node24.22 plus tsx and
`scripts/dev-cli.ts` directly; installed Playwright attached only to the CLI-owned browser/context.
No native launch/new browser stack, route mocks, source captures or request interception.

Actual successful moderation correlations from normal unified server logs:

| Operation | Browser transport/envelope | Server request ID |
| --- | --- | --- |
| List approval |200 / result|`9f3b9923-b99e-4280-8d2e-dc98420cf0a1`|
| Detail published denial |200 / result|`542ddb95-dfe0-403c-b668-a9dd9937302a`|

Stale denial is **HTTP200 / serialized status409**, explicitly parsed from the captured error envelope.
No standalone matching server request ID was extracted for it; none invented. Grant/revoke both
HTTP200/result. Log paths did not directly match browser remote-request paths in the first correlation
attempt; successful IDs above are correlated by the explicit server moderation operation/outcome,
not by a guessed route or HMR explanation. Final log capture347 records below1000 cap;
filtering since this attempt's auth entry yields **136:106 server/30 client/0 runtime**, **0 observed
warn/error/fatal and0 HTTP500+**. Bounded logs, not a global warning-free or ledger guarantee.

Helper limits: first mailbox helper incorrectly expected a main element on a JSON response; fixed
by reading the normal endpoint response privately. A creation-selector timeout and early list clicks
before hydration produced no accepted creation/moderation; canonical O-draft remained Draft until
counted approval. Subsequent counted list interaction proved normal filter interactivity after
network-settled readiness and captured the actual command. No500 was blindly retried. An offline
final comparator initially used the wrong vote-summary property; corrected to the real exposed
`votes` object. These helper failures are not additional application FAIL cases.

**Output-safety limitation disclosed:** all normal CLI stdout and stderr were privately captured in
0600 files from creation under0700 before parsing, with no raw CLI/session/identity/capability output.
One diagnostic did print string-literal-redacted helper source structure rather than only allowed
status/count/hash fields; it contained no identities, credentials or raw literals, but does not meet
the strict constant-only output requirement. One derived field-path diagnostic file was initially0644
inside the0700 directory, then corrected0600; it was not CLI stdout/stderr. Final directory/file audit
is0700/all0600. Do not describe this as flawless output-safety compliance.

Final normal auth status verifies the same entry owner **Themis1**, actual document **English**,
B Access reload **grants0**. No viewport or locale changes were made, so none needed restoration.
Final authenticated `/account` returned200; Root5184 left **UP**. Normal CLI confirms **Browser closed**.
All normal browser/auth/CLI/document leases **RELEASED**. **No15.** Layout/viewer replay, all20 PG cases,
real concurrency/ledger rows, mounted late-vote/accepted-receipt behavior, full-suite/build/all23 and
native translation quality remain unexecuted. New analysis dataset/OneShot proposal remains
**UNAPPROVED**; no task notification was treated as consent. Parent owns bug disposition and any retest.

## Latest actual metadata/privacy/layout postfix — Root5184, 2026-10-19

**7 PASS / 0 FAIL / 0 BLOCKED, separate and nonadditive. BOUNDED FUNCTIONAL RUNTIME PASS;
parent accepted within functional scope; de3 transition and 3d metadata source reviews have no blockers.** Source stable; no source edits, fixture creation or
further moderation. Author26 source/ACL/mock checks are separate. Parent accepts this bounded functional scope; de3 transition and3d metadata source reviews
have no blockers. All20 PG cases and mounted-vote replay remain UNEXECUTED.
No15. Read AGENTS, development/frontend/access/logging/conversation-administration guidance, browser
skill, full canonical14/matrix and both fix handoffs. This retests only the two conversation-aware
repository metadata checks; no permission policy, DTO, SQL projection, transition or data changes.

### Fresh bounded cases

| Case | Actual normal application evidence | Result |
| --- | --- | --- |
|14-R01 Scoped moderator permitted metadata/controls|Owner privately captured terminal O-draft reason/type/reviewer/actor. B-only MODERATOR and genuine dev login; fresh list/detail documents200 and independent data200, canReadParticipantData true. List reason/type and detail reason/type/reviewer/actor exactly match owner. Body exact, status rejected; Denied controls0. Existing long Draft Confirm1/Deny1; existing Published Confirm0/Deny1. No moderation submitted.|**PASS — resolves14-P-D01**|
|14-R02 EN recorded-desktop geometry/keyboard|1440×810, actual seven opinions/209-character body/1,767-character saved reason; numeric containment, ordinary Tab reaches both pending controls with focus-visible, readable detail path.|**PASS**|
|14-R03 EN narrower-desktop geometry/keyboard|1120×810, same real content; inner horizontal overflow contained, Tab/focus-visible reaches both controls and ArrowRight scrolls inner table; no page overflow.|**PASS**|
|14-R04 SK recorded-desktop geometry/keyboard|1440×810 after normal sidebar language selection; authored English body/reason retained, platform singular row statuses and plural filters match06, controls keyboard reachable.|**PASS**|
|14-R05 SK narrower-desktop geometry/keyboard|1120×810, same real content, numeric containment and ordinary Tab/focus-visible/ArrowRight inner scroll. Denied canonical detail also has exact readable body/reason, no moderation controls or page overflow.|**PASS**|
|14-R06 Viewer privacy/control boundary|Owner changed only same B grant MODERATOR→VIEWER using Access UI. Same QA fresh list/detail documents200/data200, participantData false/canModerate false. All list reason/type/authorName null; detail reason/type/reviewer/actor/author null. List/detail Confirm/Deny0.|**PASS**|
|14-R07 Viewer captured valid-command denial|Privately audited prior successful O-draft denial capture: prior HTTP200/result, POST, genuine remote path/body and decoded exact O-draft ID. Replayed original body once in same-origin browser credentials with only ordinary Accept/Content-Type headers, no copied Cookie/Auth. Actual **HTTP200 / error envelope top-level status403**, not400/409 or outer CSRF403. Owning command checks moderation permission before transition. No other record/body or guessed payload.|**PASS — permission boundary, not new moderation success**|

### Real-content geometry

Public reference JPEG header establishes1440×810; no image content printed. All7 rows render in
all4 configurations. Actual209-character Draft has80-character token; actual saved denial reason
is1,767 characters. No fake labels/styles/DOM/network or authored-content changes.

| Locale / viewport | Document scrollWidth | Main width | Inner visible / scrollWidth | Status/date intersections / cell escapes | Keyboard |
| --- | ---: | ---: | ---: | ---: | --- |
|EN1440×810|1440|1176|1094 /1094|0 /0|Tab Confirm+Deny, focus-visible|
|EN1120×810|1120|856|774 /1024|0 /0|Tab Confirm+Deny, focus-visible; ArrowRight scrollLeft13|
|SK1440×810|1440|1176|1094 /1094|0 /0|Tab Potvrdiť+Zamietnuť, focus-visible|
|SK1120×810|1120|856|774 /1024|0 /0|Tab Potvrdiť+Zamietnuť, focus-visible; ArrowRight scrollLeft2|

Status text-node range rectangles stay within their cells/outside date-cell bounds; document width
never exceeds viewport. Body/reason links expose full readable text; wrapping preserves content.
SK denied detail at1120 has document scrollWidth1120, exact full reason/body and no controls.
SK singular row statuses/plural filters verified against06; CSS capitalization affects innerText,
not wording. English-authored content remaining English in SK is correct. Four table-cropped
screenshots stay private; no identity-bearing image attached. No mobile/native wording claim.

### Preservation/restoration — controls, not extra functional PASS

All8 final application data reads200; **all8 owning page payloads deep-equal entry**. All7 full
exposed opinion objects exact, owner O-draft detail exact; no moderation/body/reason/reviewer or
assessment changes in this retest. O-draft remains terminal Denied, original body SHA256
`ac7320ca143733d9716b7d38037f9d0542f64594a4e52b47ae42b77d84c9671e`. Retained209-character Draft
`2045d226-a67d-4783-a818-82647aded60c` retains complete/mock/needs-review/question and body SHA256
`6d8d8ab5901b4011418a15bfcabc8401b0bd92347e0ae3a713f49d12bc28272b`.
Final **7=2 Published/4 Denied/1 Draft**; overview queue still contains long Draft.

Summary independently103 conversations/13 members; members array13 and full roles/member payload
unchanged, including new-QA's existing participant membership. Full Settings and ambassador payloads
exact, preserving original Round2Scoped Active Amba. Flow inventory and archived C detail exact:
A/B active unanswered step2/3/full configs; C archived/full config/First2/Second0/blank0.
Only B grant0→MODERATOR→VIEWER→0; final Access reload revoke controls0. Auth verifies original
Themis1; session timestamps differ after legitimate logins, so byte-equal auth output NOT claimed.
Normal language UI restoredEN, original actual viewport1280×577 restored before close. Final
owner `/account` document200; server5184 UP. Normal CLI confirms Browser closed. All normal
source/document/auth/CLI/browser leases RELEASED.

### Evidence, logs, privacy and limits

Private **`/tmp/juno-realapp14-metadata/`** directory0700/files0600 from creation under umask077,
explicit creation modes; final recursive audit passes. Complete canonical comparisons, identities,
capture/replay, numeric rectangles/focus, screenshots, CLI stdout AND stderr stay private. Prior
helper source audited in-memory with hash/launch/source-capture/privacy predicates; not dumped or
executed. Only legitimate prior request evidence reused. Installed Node24/tsx/scripts/dev-cli.ts
directly; installed Playwright attaches only to CLI-owned browser, no new stack/context/SDK/harness.
No source capture, auth JSON editing, SQL/admin/secrets/config-value access, package manager,
provider/worker/mail/queue/job/report/vote/answer/consent, content mutation, commit/reset or15.

No response x-request-id header found; none invented. Unified CLI window **458 records:82 server /
28 client /348 runtime**, below1000 cap. Server/client warn/error/fatal0, observed HTTP500+0.
Runtime has348 error-level diagnostic/stack records,232 containing existing `derived_inert` marker;
not348 independently typed failures, not warning-free, not diagnosed as HMR or attributed to this
fix. No natural500 to correlate. Bounded replay correlation is recorded below; logs are not ledger
proof. Actual transport200 and serialized403 are distinguished.

**Output-safety deviations:** initial technical artifact inventory emitted filenames/sizes/modes
outside constant/status/count/hash allowlist. Optional unavailable Python image-library probe emitted
ModuleNotFoundError traceback before direct JPEG-header parser replaced it. Neither exposed identity,
authored content, credentials, CLI output or helper source, but strict constant-only output compliance
is NOT claimed. Actual CLI stdout/stderr always captured privately before parsing. First SK grammar
comparator used CSS-transformed innerText; corrected to textContent and reran all4 configurations.
First replay comparator looked for nested error.status; corrected to actual top-level403 without
resending. These helper corrections are not product FAILs or fabricated successful requests.

All20 SQL history cases **UNEXECUTED**. No PG concurrency/locking/rollback, entire immutable ledger,
mounted late-vote/accepted-receipt replay, full suite/build/all23 or native translation-quality proof.
Latest canonical fields do not show every ledger row. Session/view history and access-grant audit
transitions may persist: **not globally unchanged DB**. Analysis data/OneShot remains UNAPPROVED;
notifications are not consent. Parent accepted within bounded functional scope; de3 transition and 3d metadata source reviews have no blockers. All20 PG cases and mounted-vote replay remain UNEXECUTED; no full-suite/all23 acceptance.


#### Safe request correlations for latest retest

Normal server log scoped canonical O-draft detail GET200: `bad96c01-3a7b-4254-8a34-afc9b12e4053`. Final owner
`/account` GET200: `19aea5d2-b262-449f-976c-ec287d700f45`. Matched actual method/path/status/actor and bounded
window; no identity or raw payload published. No standalone exact replay request ID was extracted;
its private HTTP200/error-status403 capture is the command evidence. A near-time POST alone is
not promoted to definitive request correlation.
