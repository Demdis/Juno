# Acceptance 03 — Role-aware organization overview

## Current disposition — bounded functional runtime PASS after counter retest

**CURRENT FUNCTIONAL RUNTIME PASS**, under the parent's authorized bounded acceptance scope.
Separate post-fix run: **5 PASS / 0 FAIL / 0 BLOCKED**, Root5184, 2026-10-18 approximately
21:47–21:49 UTC, before creating the new ticket-02 member. The original **8 navigation/read PASS**
remain historical; the additional original **overview-count FAIL (0 versus list 1)** is explicitly
retained and resolved by this fresh retest, not erased or combined into an arbitrary total.
Full mutation matrix/build/suite/all-23 gates remain pending. **04 was not begun.**
See the separate post-fix cases at the end. This acceptance is runtime evidence, not promotion of
the author's/reviewer's eight pure Node cases into application cases.

## Original navigation/read run — retained historical disposition

**8 PASS / 0 FAIL / 0 BLOCKED in the bounded ticket-03 navigation/read cases below. Parent review pending.** Real Root application http://localhost:5184, 2026-10-18 approximately 21:13–21:26 UTC. No full mutation matrix, moderation operation, suite, build or all-23 sign-off. Ticket 04 NOT RUN.

Used existing Node 24.22.0, installed tsx, scripts/dev-cli.ts and its normal browser/auth. Private redacted evidence: `.dev/acceptance-sequential-03/`, directory 0700/files 0600. No package manager, SQL, credential-file inspection, provider/email/worker/queue invocation, private harness, source fix or commit.

## First documentation repair

Moved existing Root `working/access-page-authorization-fix.md` to this canonical working directory, byte-for-byte, without modifying other Root working files. SHA256 before and after: `1d5fda03eef008fe1533f5f6de40d4c553eb9eaa70a4b74356a3a306b09151c9`. Canonical destination was absent. Both acceptance-01 and matrix already reference `access-page-authorization-fix.md` in their own directory; the target now resolves. The literal prefixed name `reportaccess-page-authorization-fix.md` did not exist.

## Trusted actors, fixtures and safety

Normal development Users application verified Round2 Scoped Verification is permanent, unverified-email, demdis participant; Card Demo User permanent/verified with zero memberships. Owner Themis1 remains owner. Owner Members identifies exactly the QA member, baseline participant, and offers viewer/moderator/admin/participant undo choices. Twelve members throughout.

**Important baseline correction:** current owner Ambassadors UI actually shows Round2 Scoped Verification as an **Active** ambassador of the disposable conversation, with an existing invitation accepted count 1. Earlier reports said no accepted assignment; they are not current baseline proof. This phase created/accepted/revoked no ambassador assignment or invitation and did not reuse invitation capabilities. Existing active assignment was retained. Thus scoped grant phases have participant organization role plus the pre-existing ambassador assignment; grant-specific canonical overview access and moderation permissions were independently observed, not inferred from the ambassador link.

Source preflight traced Members action → request-bound organization repository `updateMemberRole` → authorization `auth.api.updateMemberRole` → installed Better Auth CRUD-members implementation. The latter updates membership and optional hooks, with no delivery call; configured organization hooks concern invitation auditing, not member-role delivery. Repository appends `member.role.updated`. No email transport was exercised.

Grant sequence through owner Access UI: 0 → viewer 1 → moderator 1 → revoked 0. Only disposable conversation affected. Grants were removed before global-role phases. Global sequence through owner Members UI: participant → viewer → moderator → admin → **participant**. Ordinary Save and server-returned row state plus fresh reads establish outcomes; no SQL rollback. Natural append-only role/grant history remains intentionally.

Locators: **B** is `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`; **F** is existing `/o/demdis/admin/conversations/round2-unassigned-control-disposable`. Owner proved F exists with HTTP 200 before scoped HTTP 403 checks.

## Actual cases

| ID | Expected | Observed | Result / private evidence |
| --- | --- | --- | --- |
| 03-01 | Owner retains full authorized overview, clickable conversation/member summaries and sidebar | Overview HTML/data 200, 103 conversations (9 open/2 draft/92 closed), 12 members; summary Conversations click reaches canonical list, browser Back returns overview, summary Members click reaches Members; sidebar retained, create action shown | PASS — `owner-overview.txt`, `owner-summary.txt`, `owner-nav-result.txt`, `owner-memberwait.txt`, `owner-members-ui.txt`, `owner-reads.txt` |
| 03-02 | Scoped viewer discovers only assigned conversation, no membership directory/org totals or management controls | Overview/list HTML/data 200: assigned scope, 1 conversation/open 1/draft 0, members null; list only B. Canonical B 200, read/flow/report true; update/publish/flow-manage/moderate/participant-data/access-manage false. Members and Access HTML 403; Members data outer 200/error node 403. F HTML 403, data outer 200/error nodes 403. Actual click B, Back and reload work | PASS — `scoped-viewer-reads.txt`, `scoped-viewer-ui.txt`, `scoped-viewer-reload-summary.txt` |
| 03-03 | Scoped moderator keeps same discovery privacy while adding scoped moderation/participant-data read only | Same one-conversation summary/list, members null, F and Members denied. B data canModerate/canReadParticipantData true; update/publish/manage-flow/manage-access false. Owner later reload confirms grant is Conversation moderator | PASS — `scoped-moderator-reads.txt`, `scoped-mod-ui.txt`, `owner-moderator-persist.txt` |
| 03-04 | Global viewer sees organization conversations, but no member management or conversation mutation | Organization-scope 103 conversations, member count null; F and B 200; Members/Access HTML 403, Members data error 403. Workspace/read-source true; edit-source/moderate/manage-members false; B participant-data false. No create/settings/access controls in actual UI | PASS — `global-viewer-reads.txt`, `global-viewer-ui.txt`, `global-viewer-b-ui.txt` |
| 03-05 | Global moderator adds moderation and participant read, not member administration | Organization-scope 103/member count null; B/F 200; Members/Access HTML 403, Members data error 403. B/F canModerate and canReadParticipantData true; update/publish/manage-access/manage-flow false; source edit false | PASS — **`global-moderator-actual-reads.txt`**, `global-mod-actual-ui.txt` |
| 03-06 | Admin retains full authorized organization overview and member navigation | Organization scope 103 and members 12, sidebar and summary Members/Create visible. B/F/Members/Access 200; B management booleans true. No mutations by QA-admin beyond reads | PASS — `admin-reads.txt`, `admin-overview-ui.txt` |
| 03-07 | Existing ambassador-only assignment appears via normal organization entry/list, leads to restricted canonical destination and survives reload | With org participant and grants 0, overview has Conversations path; list renders Your ambassador conversations, B, All 1. Click reaches B/ambassador; reload stays there with only Ambassador conversation navigation. B and B/access requests follow redirect to ambassador rather than granting administration; data returns redirect envelope. F and Members remain 403 | PASS — `owner-ambassador-text.txt`, `participant-list.txt`, `ambassador-ui.txt`, `ambassador-reloaded.txt`, `ambassador-reads.txt` |
| 03-08 | Known nonmember cannot acquire overview/list/member/conversation data | Card Demo User: overview/list/Members/B/F/Access HTML 403; actual data outer 200 with serialized error-node 403, not successful data | PASS — `outsider-reads.txt`, `dev-identities-final.txt` |

Actual request observations include timestamps, HTTP, selected canonical data/permission values and redirect/final-path distinctions. No response request-ID header was present. Normal log correlation is retained in `safe-logs.json`: **295 bounded records: 238 server / 48 client / 9 runtime; zero parse errors, zero observed HTTP 500+; 3 warn/error-level records**, selected safe fields only. Warning messages were not classified in this compact extraction; no warning-free or global logging certification is claimed. Examples: archived C GET 200 request `0b83075c-1966-4bf9-95f2-d9dc73de0c35` at 21:25:29.051Z; final flow GET 200 `f2bd0294-24cf-4c55-a6b2-c3f05cdf94c2` at 21:25:41.091Z. Log paths normalize SvelteKit data requests; wire/envelope observations remain in reads artifacts.

### Safe request correlation from the existing captured window

No new application journeys were run to obtain these IDs. Correlation is by timestamp, method and normalized path; wire outcomes are independently recorded in the read artifacts. An outer data HTTP 200 with an error node is not an authorized page success.

| UTC / operation | Actual HTTP / outcome | Safe request ID |
| --- | --- | --- |
| 21:19:32.959 owner set viewer grant B/access | POST 200; owner loaded list becomes viewer 1; scoped B read succeeds | `369046d0-3542-4489-af94-0c9fda71490a` |
| 21:19:36.182 scoped viewer Members | GET 403; separate data GET 200/error node 403 | `e7b0db06-c37c-4dcc-92ea-6a9d092bcb77` |
| 21:19:36.451 scoped viewer existing F | GET 403; separate data GET 200/error nodes 403 | `07899d91-2c1b-4c53-9883-139aa8b13ccd` |
| 21:20:00.201 owner set moderator grant | POST 200; owner subsequent loaded list shows Conversation moderator | `18b1f19f-9107-4855-a588-08a7a7d6e2e6` |
| 21:20:21.174 scoped moderator existing F | GET 403; separate data GET 200/error nodes 403 | `4e7c9029-f012-48b9-a09e-8b1045074881` |
| 21:20:25.297 owner revoke temporary grant | POST 200; loaded list 0 before any global role elevation | `a58bdd5d-4e6b-418b-a2dd-b958ba0ddb00` |
| 21:21:13.708 owner member-role save | POST 200; subsequent canonical Members and global viewer session prove viewer | `28d97134-8a20-4edb-987b-cbb625852a33` |
| 21:22:40.840 owner moderator-role save | POST 200; returned row and later QA session prove moderator | `b5c43d39-058a-4af8-bd0b-c93e0638fe49` |
| 21:24:03.536 owner admin-role save | POST 200; returned Admin badge and actual admin data prove admin | `3e2e8df1-6aaa-4b7d-b42a-122b2288978b` |
| 21:24:29.465 owner participant restoration | POST 200; subsequent canonical GET and dev Users prove participant | `8a0f98e8-6e68-4a33-94b4-7247df4b45f1` |
| 21:25:08.118 Card Demo User overview | GET 403; separate data GET 200/error nodes 403 | `c9201dd4-ca65-4e5e-9e60-07f131c7c87c` |

Earlier additional role-save requests returned HTTP 200 but did not establish intended changed-role state; they are not extra PASS cases and are retained in the captured log. Successful canonical observations, not POST 200 alone, establish the role transitions above.

## Findings and observation limits

**Historical additional counter finding — FAIL:** ambassador-only overview summary showed **0**
conversations while its normal conversation list correctly showed **1** assigned ambassador
conversation. This is derived from the original captured runtime evidence, not a new journey or
ninth navigation PASS. It was a visible summary/list inconsistency, not a leak or lost assignment.
The original eight navigation/read cases remain PASS; the count failure is retained separately.
The post-fix run below resolves this finding; it does not erase it.

Automation initially sampled Access's remote-query loading state as 0 after reload; later fully loaded owner view confirms persisted viewer/moderator 1 and final 0. Initial global-moderator capture still showed viewer and is **not** moderator evidence. Early Save/navigation/readiness attempts did not prove changed roles; final explicit selected-value and returned role-badge waits established moderator/admin/restore before claims. No invented application cause assigned to these timing observations. Wait timeouts are not counted as app FAIL or extra cases.

Permissions here are server-returned read/UI observations, not successful/denied execution of every mutation. No moderation, analysis run, source edit or owner-only organization-events matrix performed. No mail GET/send/invitation experiment. Parent's separate local-mail pure checks do not certify actual capture producer/consumer.

## Preservation and release

Owner canonical Members GET after restoration: QA exact **participant**, owner row **Owner/noneditable**, **12 members**, English. Normal Users application independently confirms QA participant. Final fully loaded Access has **0 scoped grants / 0 Revoke buttons**.

Both retained active QA card IDs are present in final flow inventory; no card/content/answer/lifecycle mutations were made. Existing steps 2/3 were not changed, but final compact capture did not independently extract step labels. Archived C is Archived with **2 responses, 2 answered, 0 blank**, two original First response rows; Second 0 was not independently re-extracted in the final compact read. Snapshot and preservation observations are retained; no global database-unchanged claim.

Cleanup was already completed before the continuation request: `restored-members.txt` (21:24:30 UTC), `dev-identities-final.txt`, `owner-final-grants.txt` (21:25:16 UTC), final preservation captures and `browser-closed.txt` (21:25:43 UTC) are the existing evidence. Continuation verified those redacted captures, private modes, move hash and links without reopening the browser or rerunning journeys.

CLI final live identity **themis_user_1**. Browser **CLOSED**. Final Root5184 `/__dev/users` health **HTTP 200**, server left **UP**. All normal Root5184 browser/auth/CLI and canonical writer ownership **RELEASED**. No operations on 5173/5183. Saved owner auth retained.

03 was ready for parent review at that historical handoff; **next ticket 04 only after that review**.
02's original 10 PASS/0 FAIL/10 BLOCKED report and later mail/lifecycle follow-ups are separate;
these role/read observations do not by themselves close invitation lifecycle acceptance.

## Post-fix counter and authorization retest — 2026-10-18

Read canonical [source handoff](ambassador-overview-summary-fix.md) and
[independent review](ambassador-overview-summary-review.md) (actual review filename; no blocking
findings). Existing normal saved-auth/browser/Node24.22+tsx/CLI only; no new harness, SQL/admin,
credentials/configuration inspection, source fix, package manager, service/provider or commit.
Continued the existing private helper infrastructure, artifacts under
**`.dev/acceptance-02-mail-followup/`**, directory **0700**, files **0600**. All observations are
actual Root5184 application UI or same-origin canonical reads. Eight pure Node checks remain
source-review evidence only.

Baseline: Round2 Scoped Verification **organization participant, scoped grants 0, pre-existing
Active ambassador assignment** for B. No membership/assignment role change in this retest. Owner
normal Access UI temporarily assigned **viewer** to this existing QA member for B, then normally
revoked it. Only the authorized scoped grant and durable set/revoke audit history were added.

| ID | Actual expected/observed runtime outcome | Result / private evidence |
| --- | --- | --- |
| 03-R01 | Ambassador-only overview **1/open 1/draft 0**, no member summary; list **All 1** with one own ambassador destination, no F link. Actual Recent B click reaches own B/ambassador | PASS — `a-scoped-overview-*.json`, `a-list.private.txt`, `a-recent-result.private.txt` |
| 03-R02 | With grants 0, unauthorized F document **403**, data **HTTP 200 / type:data / error nodes 403,403**; generic B follows redirect to own ambassador (**final HTTP 200**, redirected true), not readAll | PASS — `a-scoped-safety.json` |
| 03-R03 | Owner normal UI viewer grant persists **1**; overlapping authorized generic B and existing ambassador assignment produce overview **1**, list **All 1**, not 2. Generic B now readable without ambassador redirect only because of explicit viewer grant; F still document403/data200/error403 | PASS — distinct `a-scoped-overview-*.json`, `a-grant-persisted.private.txt`; actual overlap observations |
| 03-R04 | Normal owner Revoke restores fully loaded Access **0**; fresh participant overview/list stay **1**, generic B redirects to own ambassador again; F remains denied. Existing assignment retained | PASS — `a-revoke-persisted.private.txt`, final `a-scoped-safety.json`, `a-list.private.txt` |
| 03-R05 | Owner global overview before and after retest, **before any new member**, remains **103 conversations / 9 open / 2 draft / 12 members**, English | PASS — `a-owner-overview.json`, `a-owner-final-overview.json` |

These **5 PASS / 0 FAIL / 0 BLOCKED** are one bounded post-fix run, not a rerun of all eight
roles and not a sum with old counts. Actual overlap observation: own-ambassador list links become
0 because the generic-grant row wins deduplication, **All remains 1**; this is expected, not a lost
assignment. No broad authorization, member directory or foreign conversation read was gained.

Safe unified-log correlation: viewer grant POST HTTP200
`6b5f03b3-f3ce-4f02-b551-5bb192052ee7` at 21:48:22.851Z; revoke POST HTTP200
`f23a6f32-b4ae-411e-817c-cddc16a2c5ef` at 21:48:56.921Z. Success is established by returned UI and
fresh canonical reads, not outer HTTP200 alone; action envelopes were not separately retained.
Combined continuation window including subsequent 02: **326 records / 253 server / 73 client /
0 runtime**, bounded CLI cap600, zero observed HTTP500+ or warn/error-level records. This is not an
03-only count or global warning certification; private `continuation-safe-logs.json` correlates
safe route templates/request IDs.

Observation correction: an initial Revoke lookup ran before the remote list loaded and found no
button; waiting for the real Revoke control then performed the sole successful revoke and confirmed
0. The overlapping-viewer B response was correctly nonredirected, not misclassified as ambassador
or readAll permission. No app failure or source workaround was involved.

Final combined handoff after the separately documented 02 lifecycle: Themis owner/English restored,
Round2 Scoped exact **participant / grants 0 / original Active ambassador assignment**. 02 intentionally
adds one verified QA participant membership, so final member count **13**, not a 03 count regression.
Original two active cards steps2/3 and archived C **2 answers / First2 / Second0 / blank0** confirmed
unchanged. Browser **CLOSED**, Root5184 server **UP** (health200); saved owner auth retained.
All normal Root browser/auth/CLI and canonical documentation ownership **RELEASED**.
No 04 work; parent owns next-ticket handoff. Global build/suite gates remain pending.
