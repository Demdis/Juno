# 03 — Make organization overview navigation role-aware and discover assigned conversations

## Latest — counter post-fix functional runtime acceptance, 2026-10-18

**CURRENT FUNCTIONAL RUNTIME PASS** under parent-authorized bounded acceptance. Separate retest
**5 PASS / 0 FAIL / 0 BLOCKED**: ambassador overview/list both1, actual Recent→own ambassador;
foreign document403/data200/error403 and generic-B ambassador redirect retained; temporary normal
UI viewer overlap remains1/not2, revoke restores0 and original ambassador-only behavior; owner
counts unchanged103 conversations/12 members before the separate02 new-member phase.

Original **8 navigation/read PASS** and additional historical **counter FAIL (overview0/list1)**
are preserved separately, not combined or erased. The retest resolves that counter failure.
[Post-fix cases, HTTP/envelopes and preservation](../working/acceptance-03-role-aware-overview.md#post-fix-counter-and-authorization-retest--2026-10-18).
Source/independent review pure checks are not app counts. No full mutation/build/suite/all23 claim.
The subsequent02 phase intentionally retains one new participant member (final13). Owner/English,
scoped QA participant/grants0/original active assignment, cards/history preserved. Browser CLOSED,
server UP, all browser/auth/CLI/documentation ownership RELEASED. **04 not begun; parent handoff next.**

## Original sequential application QA — retained 2026-10-18 history

**8 PASS / 0 FAIL / 0 BLOCKED** in bounded actual Root5184 navigation/read cases; parent review pending. Owner, scoped viewer/moderator, global viewer/moderator/admin, existing ambassador and nonmember exercised. QA role restored to participant, scoped grants 0, owner/English restored, browser closed/server UP. Existing active ambassador assignment was confirmed and retained; overview summary 0 versus list 1 recorded as a follow-up inconsistency. No full mutation matrix, moderation, email, suite/build/all-23 sign-off.

[Current 03 cases and release](../working/acceptance-03-role-aware-overview.md) · [Sequential matrix](../working/acceptance-test-matrix.md).

## Historical status — 2026-10-18 coordinator evidence

**Implemented/reviewed; scoped and ambassador discovery sampled PASS. No full acceptance sign-off.**

- **Evidence:** Round 2 observer sees only assigned conversation, no directory/org totals; unassigned draft 403; ambassador-only restricted destination and canonical redirects, not admin grants.
- **Remaining gates:** Full valid-payload mutation/count/privacy/role matrix; final localization/runtime and integrated checks.
- **Shared gates:** Full pre-localization suite **987 PASS / 10 FAIL / 0 skipped** across
  **172 files / 997 tests**, not green; localization workflow **wf_2acb3226ef18 IN PROGRESS**.
  No final E2E/build/Cloudflare pass. Counts are separate/overlapping runs, not additive.
- [Current matrix](../working/implementation-progress.md) ·
  [Independent dispositions and reports](../working/status-verification-update.md).

### Prior status history — superseded by the latest status above

## Current implementation status — first round-3 update

**Implemented; scoped review clean; partial runtime.** No full acceptance sign-off.

- **Evidence:** Scoped permission tests and shared 15 server + 1 Chromium rollback regression; owner/moderator navigation and direct Members 403 observed.
- **Remaining acceptance gates:** Complete scoped-only/ambassador UI discovery and inaccessible-count matrix; localization and final checks.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Navigation/access defect and improvement · **Decision:** Requested, exact role matrix needs confirmation

## Problem and final direction

Organization overview should work as an entry point for administrators and people with access to
particular conversations. Its summary items should navigate to the corresponding lists, alongside
the existing sidebar. Non-administrators must not see unrestricted conversation/member administration.
R2 raises a possible ambassador discoverability issue: an assigned conversation appears reachable
through another route but is reported missing from the organization's list. The footage may instead
show a different conversation or correctly restricted membership; reproduce with a known assignment
before declaring a lost-access defect.

## Acceptance checks

- Conversation/member summary entries lead to their authorized lists; retain sidebar navigation.
- Organization administrators retain access to their full authorized overview.
- Conversation-scoped users see only conversations they may access, with appropriate available actions.
- An ambassador's assigned conversation appears through the normal organization entry/list path.
- Member-management navigation and data are withheld when the user lacks permission; enforce this
  in each server boundary, not merely by hiding links.
- Counts and summary data do not leak inaccessible conversations or memberships (security check
  derived from the requested scoped overview).

## Supporting evidence

- **R1 03:41–04:22, cues 45–59:** [Transcript](../sources/recording-1.md#cue-45) · [Video](../watch.html?recording=1&t=221.12).
  Dual access through sidebar and clickable overview summaries.
- **R1 07:32–09:10, cues 122–159:** [Transcript](../sources/recording-1.md#cue-122) · [Video](../watch.html?recording=1&t=452.64).
  Cue 148: “konverzácie budeš vidieť len tie, ku ktorým máš pristúpiť.”
- **R1 09:16–09:26, cues 160–162:** [Transcript](../sources/recording-1.md#cue-160) · [Video](../watch.html?recording=1&t=556.48).
  Overview navigation request reiterated.
- **R2 26:19–26:44, cues 501–514:** [Transcript](../sources/recording-2.md#cue-501) · [Video](../watch.html?recording=2&t=1579).
  Ambassador conversation-discovery scenario; verify the exact account, invitation and conversation.
  The primary visual review does not conclusively establish a missing assignment.

Visual context: [organization overview at R1 04:10](../evidence/r1-04m10s.jpg) shows the conversation/open/draft/member summaries discussed as navigation targets. [Ambassador at R2 26:30](../evidence/r2-26m30s.jpg) confirms the alternate conversation entry and scoped workspace; the list omission is supported by the surrounding video/discussion.

## Open decisions / dependencies

Clarify any confusion between overall-conversation statistics and own-source statistics without
assuming the existing two sets of counts are wrong. Do not infer a full role matrix from the mixed
participant/ambassador terminology, or rename `/admin`
to `/overview` solely from the tentative discussion. Align with [19](19-conversation-observer-access.md)
and the current ACL. Related: [01 — Account entry](01-account-organization-discovery.md),
[02 — member invitations](02-organization-member-invitations.md).
Use the existing request-bound organization repository; [implementation guide](../IMPLEMENTATION.md).
