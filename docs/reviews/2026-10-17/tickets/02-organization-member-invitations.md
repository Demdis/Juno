# 02 — Enable organization administrators to invite and manage members

## LATEST — core lifecycle follow-up, 2026-10-18

**CURRENT PARTIAL: separate lifecycle run 12 PASS / 0 FAIL / 1 BLOCKED DEPENDENCY**
(actual elapsed expiry unavailable). Original **10 PASS/0 FAIL/10 BLOCKED** and separate
**5 local-mail smoke PASS** remain distinct historical runs, not an additive unique total.

Only after03's counter/safety retest passed, actual signup page/data proved
**`isInitialSetup:false`**. One new QA platform-user identity was created normally; unverified
baseline, own local verification capture, real verification and subsequent normal password UI login
were observed. Fresh invitation/wrong-recipient unavailable denial, live resend same-link renewal
with extended48h expiry, revoke/canceled persistence and old-link unavailable, then a fresh explicit
acceptance all passed. New participant membership persisted with no implicit access; new-QA
participant→admin→viewer→moderator→**participant** role saves and Members access/restriction checks
passed in fresh normal sessions.

Intentional retained user **`43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG`**, alias new-lifecycle-QA:
**verified / platform user / demdis participant**, one membership; organization members now**13**.
Email/password/capabilities private only. New canceled+accepted invitations retained; old accepted
and earlier declined history untouched. Card Demo User still no-membership; Round2 Scoped remains
participant/grants0/original active ambassador. Owner/English/cards/archived answers preserved,
browser CLOSED/server UP; all browser/auth/CLI/documentation ownership RELEASED.

**Not full02:** actual elapsed expiry; expired-resend replacement; invitation-first signup return
continuity; independently isolated auto-sign-in after verification; exhaustive role/mutation matrix
remain unverified. Initial verification ran with the permitted dev mailbox session present; later
normal password login is separately proved, not mislabeled development login. No production email
deliverability/build/suite/all23 claim. No password reset or04 work.
[Exact lifecycle cases, HTTP/envelopes, request IDs and final fixtures](../working/acceptance-02-invitations.md#core-lifecycle-follow-up--new-qa-identity-2026-10-18).

## Prior follow-up — one bounded local invitation-to-decline flow

**Separate follow-up: 5 PASS / 0 FAIL / 0 BLOCKED in this bounded scope**, Root5184,
2026-10-18 21:36 UTC. Actual owner Members UI created exactly one participant invitation to the
existing verified no-membership QA fixture after a fresh HTTP 200/local-only/private-no-store gate.
Recipient's own actual mail capture contained the new invitation/copy; capability matched the owner
fresh link. Correct consent rendered; recipient explicitly **declined**, fresh owner reload showed
declined, and recipient still had **no membership**. Own-inbox/query isolation passed. This proves
actual local producer/consumer/recipient UI, **not provider delivery**. Retained one declined QA
invitation/history, fingerprint `81139b4ba4e83303`; old accepted history preserved.

Original **10 PASS / 0 FAIL / 10 BLOCKED DEPENDENCY** remains separate historical evidence below.
No full ticket-02/all-23 acceptance: accept/resend/revoke/signup/verification/elapsed expiry and
positive role/member matrix remain unexecuted here. The 29 pure/mock tests are not app-case counts.
[Five cases, HTTP/request correlation and restoration](../working/acceptance-02-invitations.md#follow-up--one-bounded-local-invitation-to-decline-flow).
Owner/English restored, grants 0, existing active scoped-QA ambassador assignment/cards/archived
answers preserved; browser CLOSED, server UP; all browser/auth/CLI/documentation ownership RELEASED.
Ticket 03's separate pending review/counts are unchanged.

## Original sequential run — 2026-10-18 real application acceptance

**CURRENT PARTIAL: 10 PASS / 0 FAIL / 10 BLOCKED DEPENDENCY.** Root5184 real owner
member/invitation UI and inventory; canonical participant/nonmember document/data, directory API
and valid-member role-command denials. No invitation send/resend/acceptance or successful member-role
change. Enabled UI is not local-delivery proof: SSR has no `invitationEnabled` field, source provider
uses Resend, console fallback omits invitation sender; configuration deliberately not inspected.
Remaining delivery/consent/expiry/resend/revoke and fresh role/member fixtures are precisely blocked,
not passed by mock callbacks or historical tests. No full ticket/all-23/suite/build sign-off.
[Full current acceptance cases and dependency recommendation](../working/acceptance-02-invitations.md).
Owner/English, grants 0, retained cards/history intact; browser CLOSED, server UP, ownership RELEASED.
Parent may advance 03 without waiting on email. Requirements and prior evidence below are preserved.

## Prior latest status — actual test outcomes and remaining gates

**Consent assertion corrected; focused/full retest RUNNING. No full acceptance sign-off.**

- **First complete post-localization result:** 176 expected/collected/executed files,
  **1,040 PASS / 1 FAIL / 0 skip**; server 140 files/942 PASS, Chromium 36 files/98 PASS/1 FAIL.
  Included real-PG subset 20 files/100 PASS; 53 untracked test files executed.
- **Sole failure:** `invitation-consent.svelte.spec.ts:22` obsolete exact standalone organization
  locator. Actual localized paragraph correctly contains organization AND role. Coordinator checked
  UI/English messages/test and strengthened ONLY the assertion to the full visible exact paragraph;
  no application fix needed. 6b authorized focused **3 consent tests + ONE fresh all-176 retest**,
  currently RUNNING, not yet green. First owned DBs/process groups cleaned.
- **Remaining invitation gates:** actual email delivery/verification, verified recipient onboarding,
  expiry/resend/revoke and full role matrix. Earlier sampled consent and independent HTTP guard/
  expired-resend evidence stands; no combined grant inferred.
- **Shared state:** LOCAL 0022 SCHEMA_READY YES; original 0006 provenance unresolved/local-only
  exception. Localization copy/lint released; native-human wording unreviewed is a quality caveat,
  not an invented external approval gate. Historical pre-localization **987 PASS/10 FAIL** retained.
  **47e remains sole saved CLI/auth/browser owner on 5184**, runtime round 3 pending.
  Cloudflare **42f4bab6 AUTHORIZED/RUNNING preparation**, no suite result yet: private unreachable
  127.0.0.1:1 bindings/dummy .dev.vars/HOME/XDG/cache/storage, no SQL/admin/providers;
  private sync/compile/test-mode optimized build if needed authorized.
  E2E first authorization consumed; remediation/review gate, not a live authorized run.
- [Current matrix](../working/implementation-progress.md) ·
  [Actual full run](../working/full-unit-post-localization-verification.md) ·
  [First E2E attempt](../working/isolated-e2e-execution.md).

### Prior status history — superseded by the latest status above

## Current implementation status — first round-3 update

**Latest incremental status (supersedes earlier pending-fix wording below):** HTTP guard and expired-resend/new-link independently FIX CONFIRMED (shared review139 pass/15 DB skipped, not additive). Owner resend25 tests/three type fixes; callback b31937 tests pass, excluded from independent five-fix review; tester72 independent rerun pending. Real recipient/browser lifecycle and localization remain.

**Schema-ready NO; 0022 NOT applied.** Local executor `6ef2e750` blocked before ANY writes: historical 0006 applied `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940` versus HEAD `f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20`, matching timestamp. History investigator d5ec found no matching Git blob; compatibility unresolved. No history/ledger waiver. [Application precheck](../working/local-migration-application.md).

**Implemented; review fixes in progress.** No full acceptance sign-off.

- **Evidence:** 40 server + 3 Chromium implementation tests; lifecycle audit 23 tests (post-mutation, NOT atomic); telemetry 31 tests before latest callbackURL correction.
- **Guard update:** Direct HTTP invitation guard owner `309f15bf-186a-46f` completed: **59 focused tests**, including **25 new real-plugin HTTP/API regressions** (not additive); both list-invitations and get-full-organization guarded. Participants/viewers/moderators/scoped members/outsiders denied; owners/admins allowed. Remaining lifecycle/runtime/localization gates still open.
- **Remaining acceptance gates:** expired replacement/new-link behavior and callbackURL focused rerun; real recipient sign-in/register/accept/revoke/expiry flow, final translations and integrated checks. Existing Better Auth expiry/limits retained; no combined grant inferred.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Missing capability · **Decision:** Requested, policy details open · **Suggested order:** Foundation

## Problem and final direction

Organization owners reportedly cannot add members. Provide an administrator-managed invitation
flow through email or a copied invitation link. Existing users sign in; new users register; both
explicitly accept on a dedicated page. An early description of automatic membership after
registration is qualified by this later confirmation step.

## Acceptance checks

- An authorized organization administrator can invite someone by email and copy the invitation link.
- The recipient can sign in/register and reach an explicit acceptance screen for the intended organization.
- Administrators can distinguish pending, accepted, and declined invitations and revoke/delete an
  invitation or resend it, as appropriate to its state.
- Invitations expire; choose/document the actual lifetime before implementing rather than inventing one.
- Membership management and server commands enforce organization permissions, including direct URL access.
- Joining an organization does not silently grant organization-wide moderation or unrelated conversation access.

## Supporting evidence

- **R1 04:34–05:29, cues 62–82:** [Transcript](../sources/recording-1.md#cue-62) · [Video](../watch.html?recording=1&t=274.8).
  Email delivery, expiry/resending and the inability of owners to add members are discussed.
- **R1 05:54–06:40, cues 91–105:** [Transcript](../sources/recording-1.md#cue-91) · [Video](../watch.html?recording=1&t=354.4).
  Final recap includes copy-link, acceptance page, invitation states, revoke/delete and resend.
  Cue 100: “potvrdit, že to bude separat na page.”
- **R2 22:54–23:28, cues 446–455:** [Transcript](../sources/recording-2.md#cue-446) · [Video](../watch.html?recording=2&t=1374.08).
  Two-step organization invitation then conversation assignment is proposed for now, followed by a combined-email suggestion. The exact outsider flow remains unresolved; neither permits bypassing organization consent.

Visual context: [Members at R1 06:05](../evidence/r1-06m05s.jpg) shows the existing member/role list. The invitation lifecycle is a requested addition, not something the still frame can demonstrate.

## Open decisions / dependencies

Exact expiry duration, invitation/member limits, the final non-admin Members-section visibility and a
possible combined organization/conversation invitation need confirmation. Do not introduce a
pricing/limit policy from this discussion. Keep this flow separate from the existing
reusable ambassador invitation and from [19 — conversation observers/moderators](19-conversation-observer-access.md).
Start with the existing auth and request-bound organization boundaries in [IMPLEMENTATION](../IMPLEMENTATION.md).
