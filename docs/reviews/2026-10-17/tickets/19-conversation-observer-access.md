# 19 — Distinguish conversation observers and moderators from voting participants

## Latest status — REALAPP19 sequential actual verification

**10 PASS /0 FAIL /1 BLOCKED DEPENDENCY — BOUNDED FUNCTIONAL RUNTIME PASS for existing-member observer/moderator scope; parent review accepted within that scope.** Not full onboarding/export/product acceptance or a global security audit. No concrete application defect found. Current source ACL, not an invented policy, governed expectations.

- Normal owner Access wording distinguishes observers, conversation-only moderators and voting access; exact existing member search/assignment **VIEWER→MODERATOR→revoke** exercised. Outsiders must first explicitly accept an organization invitation; no combined-email design chosen or mail sent.
- Fresh viewer discovery only B: summary1/members:null, list1/assigned0 deduplicates original Active ambassador. Permitted conversation/card/Analysis/Reports reads200; C summary/answers null and opinion-private metadata null. Privileged forms and known-existing F/crossed-scope B IDs reject document403/data200-error403. Valid actual owner no-op A FormData replay under current viewer gives native403 exact permission denial, not400/409/CSRF.
- Fresh moderator canModerate=true/canCreateStatements=false/participantData=true; no body editor. Exactly **one actual Deny opinion**, authorized long QA14 Draft, saved reason QA19: HTTP200/result and canonical Draft→Denied. List/detail/owner metadata agree; other6 complete opinions unchanged. Moderator cannot open Access/Settings/Members/create or F.
- After revoke, fresh copied B overview/detail/card/Analysis requests redirect to the actor's authorized own Ambassador overview: final document200 there/data redirect, **not generic administration access retained**. Original Active assignment/participant organization role preserved.
- **Final intentional baseline7=2Published/5Denied/0Draft**; long209-character body/mock assessment unchanged, moderation/history deliberately retained.103 conversations/13 members/source165/all3 iframes/cards Astep2/Bstep3/CFirst2/Second0/blank0/settings/roles/assignment preserved. Saved Themis1EN/original1280×577, grants0, browser CLOSED, Root200/UP, all leases RELEASED. No20.
- One supplementary BLOCKED case: no populated ready report/CSV fixture; current Analysis report:null/Reports[]. No Run/new dataset/report/save/download. Numerical OneShot approval unanswered; notifications not consent. Observer experimentation/export and final outsider onboarding UX remain OPEN product decisions, not newly granted rights.18 parent-accepted available3/0/4 still PARTIAL;16/17 mounted/legacy gaps remain.

Full canonical report: `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/acceptance-19-observer-scope.md`.
Single matrix: `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/acceptance-test-matrix.md`.
Private CLI/browser/helper stdout AND stderr redirected before execution; directory0700/files0600 from creation. Bounded logs245=190server/55client/0runtime,0 warn/error/fatal or HTTP500+. No source fix/full-suite/build or new user-facing copy. Historical evidence and lower-layer limits below remain separate/nonadditive.

## Previous latest status — round-6 documentation checkpoint (historical)

**PARTIAL PASS; valid settings/card denial and foreign GET matrix now exercised.**
Successful owner UI settings/card payloads replayed with **current-actor cookies only**:
**8 actual HTTP 403 mutations denied + 8 foreign GET 403** across observer/scoped moderator.
Own read-only discovery/card suppression, normal assignment and final revoke **PASS**.
Valid terminal moderation produces **serialized 403/409 inside HTTP 200**, NOT HTTP 403/409:
owner/moderator-own 409 proves canonical-state guard reached, **not successful new moderation**;
observer/foreign 403 is bounded valid-schema permission evidence. No fresh pending owned opinions,
new successful owner moderation baseline or fresh scoped moderator transition. Prior Runtime-2/3
success retains its own scope, not a round-6 success. Same-mounted eligibility/late submission
remains untested. Safe two-step consent does not settle combined-email UX, email lifecycle or
broader analysis/export/report rights.
[Acceptance audit](../working/ticket-acceptance-audit.md#19--observers-and-conversation-moderators).

No full acceptance sign-off or all-23 completion. All application source/test writers **RELEASED**;
Root round 6 restored **themis_user_1 / EN / 0 scoped grants / logical fixture values**, browser
**CLOSED**, CLI/auth/browser ownership **RELEASED**. No SQL, new content or provider calls.
Current type gate remains **0 errors / 4 baseline type warnings**, **1,245 inputs stable**;
these are not the runtime warning population. No new app bug/SSR 500 in **237 server events**;
three historical `null.function` 500 causes remain unknown.
[Runtime warning provenance](../working/runtime-warning-provenance.md): 459 records =
147 derived_inert + 6 ownership_invalid_binding + 306 non-Svelte-tagged unclassified records,
not 459 independently typed warnings; baseline/regression and helper causation unestablished.

Bounded **0d fork-snapshot static/mock repair ACCEPTED** (71 candidate + 42 independent cases,
six static categories, 287 pins); actual fork/Vitest unexecuted, maintenance credential reuse
**not a role sandbox**. Old 847 UNAPPROVED history preserved. New **df3 SERVER-only preparation
IN PROGRESS**, no snapshot/SQL/test execution; current complete client/full/E2E pending.
Native original smoke remains **FAIL**; 2f 15:54:21 bounded candidate absence supersedes older
OS UNKNOWN only under birth/tree/UID assumptions, **not recovered API/native/all-socket latches**.
New **406c/c594 fallback UNAPPROVED**, 32 mock tests/270 pins/no native attempt; renewed
**ff58 review RUNNING**, old b2 missing-API-close BLOCKED review retained; no self-approval.
E2E **53-input intent fix statically approved / 54 guards PASS** unchanged; **third NOT AUTHORIZED,
19 cases unexecuted, two old attempts consumed**. Historical 1,041 PASS is pre-final only;
177 is old static inventory, not executed. New 21st PG file remains 18 SQL + 10 pure authored,
not SQL-executed; complete execution must retain all old 20 PG files and require zero skips.
Three policy questions asked, **no answers**; no native-speaker gate invented.
[Current disposition and shared gates](../working/implementation-progress.md#latest-evidence-disposition--round-6-partial-pass-complete-checks-pending) ·
[Actual round 6](../working/ui-runtime-verification-round6.md) ·
[Fork review](../working/full-unit-fork-snapshot-review.md) ·
[Fallback remediation](../working/full-unit-native-fallback-remediation.md) ·
[E2E bounded approval](../working/e2e-create-intent-review.md).

### Previous round-5 preface — historical, superseded above

**Partial; safe consent and scoped runtime sampled, original design unresolved.** Existing-member
assignment, explicit participant acceptance then observer/moderator grants, read-only discovery,
scoped moderation and unassigned-conversation GET denial have actual proof. Valid-payload observer
canonical-mutation denial and cross-conversation moderator matrix remain pending. Safe two-step
consent does **not** settle original combined-email versus two-step UX; do not silently choose
or infer export/report rights. Email lifecycle is not certified.
[Acceptance audit](../working/ticket-acceptance-audit.md#19--observers-and-conversation-moderators).

No full acceptance sign-off. Historical **1,041 complete PASS predates final fixes**;
**177 is superseded OLD static inventory, not executed**. No current full SQL/browser/test
collection or execution. New full-unit ownership template/native smoke remains unexecuted;
final inventory only after all source release, including the pending 21st PG file.
[Current disposition and all shared gates](../working/implementation-progress.md#latest-evidence-disposition--round-5-pass-current-full-checks-and-e2e-unexecuted) ·
[Browser-ownership template](../working/full-unit-browser-ownership.md).
Original requirements/history below are preserved; no all-23 acceptance or mandatory
native-speaker gate is introduced.

### Prior status history — superseded by the latest status above

## Current implementation status — first round-3 update

**Implemented; scoped permission tests pass; runtime partial.** No full acceptance sign-off.

- **Evidence:** Shared 01/03/19 real-DB rollback regression: 15 server + 1 Chromium; independent scoped review clean; labels render in Access.
- **Remaining acceptance gates:** Actual observer/moderator scoped UI and cross-conversation mutation denial matrix; translations, outsider consent/assignment reconciliation and final checks; no inferred export/report rights.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Access UX / role clarity · **Decision:** Rename and scope clarified; outsider flow unresolved

## Problem and final direction

Conversation access labels call viewing/moderation users “participants,” confusing them with people
who vote. Move the access UI toward **observers**, while clearly distinguishing read-only observers
from opinion moderators scoped to this conversation, not an organization-wide moderator role.
Assign existing organization members through this surface.

Outsider onboarding is not conclusively settled: cues 446–447 propose retaining organization invite,
acceptance, then assignment for now; cues 450–454 subsequently float a combined email flow. Do not
present either exact UX as final or bypass organization acceptance.

## Acceptance checks

- Access headings, search and current-access wording distinguish observers from voting participants.
- Existing organization members can be assigned observer or conversation-moderator access.
- Observers can view permitted conversation information without modifying canonical content/configuration;
  moderators can moderate opinions within their assigned conversation.
- The UI explains conversation scope without implying organization-wide permissions.
- Outsider onboarding is reconciled with the organization-invitation work before finalizing that interaction.

Cross-conversation access denial and server-side mutation rejection for read-only users are **editorial
security checks**. Observer analysis experimentation and export rights remain open; do not infer broad
analysis/report creation rights or invent screenshot-prevention requirements.

## Supporting evidence

- **R2 17:28–21:39, cues [346](../sources/recording-2.md#cue-346)–[422](../sources/recording-2.md#cue-422):**
  [Video](../watch.html?recording=2&t=1048.64). Conversation versus organization scope is clarified.
- **R2 22:00–23:28, cues [426](../sources/recording-2.md#cue-426)–[455](../sources/recording-2.md#cue-455):**
  [Video](../watch.html?recording=2&t=1320.16). Cue 428: “pozorovateľ iba vidět.”
  Contrast [446–447](../sources/recording-2.md#cue-446) with
  [450–454](../sources/recording-2.md#cue-450) before settling outsider UX.
- The [21:30 screenshot](../evidence/r2-21m30s.jpg) confirms “Pozvať účastníkov” and
  “Nájsť účastníka” alongside observer role choices.

## Handoff

Use [shared implementation boundaries](../IMPLEMENTATION.md). Keep organization invitations in
[02](02-organization-member-invitations.md) separate and coordinate visibility with
[03](03-role-aware-organization-overview.md). Both tickets retain the unresolved distinction between interim two-step assignment and the later
combined-email suggestion; this ticket does not settle that outstanding decision.
