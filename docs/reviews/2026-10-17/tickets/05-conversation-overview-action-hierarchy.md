# 05 — Give conversation overview a clear action hierarchy

## LATEST — CURRENT BOUNDED FUNCTIONAL RUNTIME PASS; parent review accepted

**CURRENT bounded functional runtime PASS:** separate actual postfix **8 PASS / 0 FAIL / 0 BLOCKED**, Root5184, 2026-10-18 23:04–23:11 UTC. Owner canCreateStatements:true/Add visible/actual clicked creation form document200 without submit. Scoped viewer and scoped moderator now have canCreateStatements:false/Add absent, exact permission403 creation document/action and outer200/node403 data. Both legitimate B/list reads200; moderator canModerate:true and real Confirm/Deny list controls retained, not clicked. Former creation-affordance failure resolved by actual app retest.

Original **12 PASS/1 FAIL** remains below; its12 prior successful clipboard/dialog/queue cases were **not rerun or added to8**. [Source fix and no-new-copy translate audit](../working/statement-create-ui-authorization-fix.md); author's19 Node policy/mock cases are not app counts. Vitest/full checks/build remain UNEXECUTED. Parent review accepted; independent dbea review found no issues. No full-suite/all23 sign-off.

Only temporary B grant0→viewer→moderator→0; no new statement or status mutation. Prior QA Published/Denied/Draft retained unchanged for14. Final Themis1/English, grants0,103 conversations/13 members, original assignment/memberships/cards2/C2answers preserved; browser CLOSED/server UP/all leases RELEASED.

[Actual postfix cases, HTTP/envelopes and request IDs](../working/acceptance-05-overview-hierarchy.md#postfix-actual-retest--2026-10-18) · [Single canonical matrix](../working/acceptance-test-matrix.md).

## Previous actual bounded runtime FAIL — retained history

**12 PASS / 1 FAIL / 0 BLOCKED**, Root5184, 2026-10-18 22:40–22:52 UTC. Native clipboard success and CDP-induced denial/selectable fallback, real distribution dialog Tab/Escape/focus return/Close, lifecycle confirmation CANCEL-only, compact canonical counters, full Opinions navigation, three authorized locally mock-assessed drafts and actual Skip/Approve/custom-Reject/reloads passed. No lifecycle transition, distribution creation or participant vote/answer.

**Read-only comparison defect:** overview correctly hides creation/lifecycle/moderation controls; linked Opinions list still renders an **Add statement** anchor. Valid viewer approval denied HTTP403/type:error, not unauthorized mutation. Further feature mutations stopped; temporary B viewer grant restored0. Parent owns disposition/fix/retest; no QA source fix or06 work.

Retain exactly3 QA statements and immutable audit: Published/Denied/Draft (fresh draft for14), all assessments complete/model mock/question before review. Final canonical counters6 statements/1 pending/3 votes/1 participant. Themis1/English, grants0,103 conversations/13 members, roles/memberships/assignments/cards/C preserved; browser CLOSED/server UP/all leases RELEASED. No full-suite/all23 or external AI-quality claim. Prior evidence below remains history, not fresh acceptance.

[Full actual cases, request IDs, private artifact reference and retained IDs](../working/acceptance-05-overview-hierarchy.md) · [Single canonical matrix](../working/acceptance-test-matrix.md).

## Current implementation status — first round-3 update

**Implemented; clipboard review correction runtime verified.** No full acceptance sign-off.

- **Evidence:** Selectable canonical URL fallback verified after injected clipboard denial; real dialog Escape/focus restore and pending approve/reload observed.
- **Remaining acceptance gates:** Complete read-only comparison, multi-item skip/reject/failure and keyboard traversal coverage; finalize copy/locales and integrated checks.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Administration UX · **Decision:** Requested; larger lifecycle redesign deferred

## Problem and final direction

Conversation overview mixes participant links, distribution setup, lifecycle/settings, statistics
and moderation without a clear hierarchy. Foreground the two common destinations—voting and the
public report—and simplify the supporting controls. Preserve useful counters and moderation rather
than treating the discussion of redundancy as permission to remove them wholesale.

## Acceptance checks

- Voting and public-report actions are immediately prominent; voting has an adjacent copy-link affordance.
- Creating a distribution link opens behind a clear trigger/dialog instead of occupying the main overview.
- Retain the interactive next-item moderation view on overview; remove its duplicate full pending
  list. Keep full-list access through Opinions rather than removing moderation or access to all items.
- Make summary cards/counters more compact; preserve useful opinion, vote and participant counts.
- Give operational/lifecycle/settings controls, counters and moderation a deliberate secondary hierarchy.
- Retain existing lifecycle semantics/confirmations and a stable tab structure.

Exact counter arrangement, graph content, action labels and final layout need a design pass;
these checks are not a pixel specification.

## Supporting evidence

- **R1 10:30–12:47, cues 190–234:** [Transcript](../sources/recording-1.md#cue-190) · [Video](../watch.html?recording=1&t=630).
  Prominent voting/report links and reducing overview clutter.
- **R1 14:14–14:58, cues 261–281:** [Transcript](../sources/recording-1.md#cue-261) · [Video](../watch.html?recording=1&t=854).
  Distribution dialog and open-voting/copy-link direction reiterated.
- **R1 15:15–16:14, cues 282–302:** [Transcript](../sources/recording-1.md#cue-282) · [Video](../watch.html?recording=1&t=915).
  Smaller counters and duplicated review representations discussed.
- **R1 53:35–53:55, cues 1012–1018**, plus **R2 00:14–00:39, cues 4–13**:
  [R1](../sources/recording-1.md#cue-1012) · [R2](../sources/recording-2.md#cue-4).
  Keep tabs stable; lifecycle-aware overview refinement can wait.

Visual evidence: [R1 11:05](../evidence/r1-11m05s.jpg) shows both the single-item pending moderation card and a separate pending-review list immediately below it—the redundancy discussed in this ticket.

## Boundaries / dependencies

Do not implement a new second sidebar, settled tab ordering, or move every settings field solely
from tentative suggestions. Title/lifecycle editor overhaul was explicitly deferred at R1
12:58–13:58 ([cue 237](../sources/recording-1.md#cue-237)). Coordinate distribution controls with
[16](16-iframe-domain-security.md) and [17](17-iframe-source-and-description.md).
Start in the existing conversation overview route and request-bound organization repository;
[implementation guide](../IMPLEMENTATION.md).
