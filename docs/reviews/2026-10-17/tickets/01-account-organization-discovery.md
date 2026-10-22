# 01 — Make organizations discoverable from Account

## LATEST — parent-reviewed sequential application acceptance

**CURRENT REALAPP ACCEPTANCE PASS for all four functional criteria.** Parent accepted the
bounded post-fix runtime review: separate **4 PASS / 0 FAIL**, original **13 PASS / 1 FAIL**
retained as history, not additively summed. Nine author Vitest specs remain unexecuted.
No full-suite/all-23/build sign-off; global gates remain pending.
[Current acceptance report](../working/acceptance-01-account-discovery.md).

## Prior latest status — 2026-10-18 coordinator evidence

**Implemented/reviewed; sampled scoped and ambassador runtime PASS. No full acceptance sign-off.**

- **Evidence:** Round 2: normal CLI auth; participant consent then observer workspace discovery, scoped moderator action and ambassador-only discovery; prior shared 15 server + 1 Chromium rollback tests, Account six locales.
- **Remaining gates:** Full valid-payload role/mutation and cross-conversation matrix; final localization compilation/parity, representative runtime and integrated/full checks.
- **Shared gates:** Full pre-localization suite **987 PASS / 10 FAIL / 0 skipped** across
  **172 files / 997 tests**, not green; localization workflow **wf_2acb3226ef18 IN PROGRESS**.
  No final E2E/build/Cloudflare pass. Counts are separate/overlapping runs, not additive.
- [Current matrix](../working/implementation-progress.md) ·
  [Independent dispositions and reports](../working/status-verification-update.md).

### Prior status history — superseded by the latest status above

## Current implementation status — first round-3 update

**Implemented; independently reviewed; sampled runtime verified.** No full acceptance sign-off.

- **Evidence:** Scoped permission tests; assignment-only real-DB rollback regression: 15 server + 1 Chromium (shared 01/03/19 slice). Account domain completed in six locales.
- **Remaining acceptance gates:** Finish scoped/ambassador rendered journey and integrated localization/check gates; sampled owner/moderator/no-membership runtime is not a complete role matrix.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Navigation improvement · **Decision:** Requested · **Suggested order:** Foundation

## Problem and final direction

People struggle to find their organizations through the existing navigation. Keep the Account
landing page and add an organizations section for users who belong to any. The later recording
repeats this request; it is not a request to redirect everyone into organization administration or
to replace the existing organization-context navigation.

## Acceptance checks

- Account shows the signed-in user's organizations with a clear way to enter each authorized workspace.
- The section is conditional on membership; users without organizations retain a sensible Account page.
- Existing account functions and organization-context navigation continue to work.
- Organization membership/access is resolved server-side; do not expose other organizations.

These checks operationalize the requested outcome; exact layout and wording were not finalized.

## Supporting evidence

- **R1 02:35–03:02, cues 31–37:** [Transcript](../sources/recording-1.md#cue-31) · [Video](../watch.html?recording=1&t=155.44).
  Cue 35 explicitly refers to “slash account” and another organization section (automatic transcript is garbled).
- **R2 33:37–34:15, cues 630–648:** [Transcript](../sources/recording-2.md#cue-630) · [Video](../watch.html?recording=2&t=2017).
  Reiteration of organizations under profile/account; a separate organization switcher is not clearly commissioned.

Visual context: [Account at R1 02:55](../evidence/r1-02m55s.jpg) shows the existing overview and joined discussions; the organization-section request comes from the linked discussion, not a claim that the full page is visible in this frame.

## Handoff

Start at `src/routes/(account)/` and the request-bound organization repository; see
[shared implementation boundaries](../IMPLEMENTATION.md). Coordinate with [03](03-role-aware-organization-overview.md)
for the destination workspace, but do not block simple Account discoverability on its redesign.
