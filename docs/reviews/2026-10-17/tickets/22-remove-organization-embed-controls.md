# 22 — Remove organization-level embed setup; create iframes per conversation

## Latest status — REALAPP22 current bounded runtime

**7 PASS /0 FAIL /2 BLOCKED editorial checks — BOUNDED FUNCTIONAL RUNTIME PASS for current surfaces; pending parent review.** Fresh owner EN/SK navigation has no organization embed setup/identity/rules workflow; ordinary identity/name/logo, Members and Sources remain usable200. Retired native GET is actual303 to ordinary settings; separate data transport is200/redirect payload. Actual source-named `updatePolicy`, `createHost`, `updateHost`, `setHostStatus` each return **native HTTP410 and enhanced HTTP410** in both locales, not HTTP200/failure410; localized native copy exact. All actions authorize themselves before payload-independent retirement.

Fresh B Distribution200 exposes3 explicit active iframe configurations, required domain/source creation UI and no organization switch;16/17 actual creation/snippet evidence reused **nonadditively**, no new22 creation. F checked normally: canonical placements0/no snippet controls; valid existing B locator under F gives404, under B200/exact restrictive CSP. This is crossed-scope locator binding, not a random-missing lookup or foreign-existing-record test. No unexposed legacy toggle value invented.

Old snippets/trusted old legacy fixture and genuine HTTPS mounted unauthorized-origin/disable checks remain **UNEXECUTED**; header proof is not mounted proof. No destructive cleanup/migration, source edit, fixture/configuration write or participant initialization. All10 canonical entry/exit captures and merged21-final DTOs exact;103 conversations/13 members/165 source choices/3 active iframes/7 opinions/cards/C/settings/roles/original ambassador configuration preserved. Final Themis1EN/grants0/original viewport/browser CLOSED/Root5184 UP/all leases RELEASED. Runtime derived diagnostics disclosed, no warning-free/full-suite/security sign-off. **23 NOT RUN; await parent.**

[REALAPP22 grouped cases, request IDs, limits and preservation](../working/acceptance-22-retired-org-embeds.md) · [Single living matrix](../working/acceptance-test-matrix.md).

Parent accepts21's available2/0/4 **existing overview/reload prerequisite evidence only**, still PARTIAL: no My report entry/live preview; publication KNOWN UNIMPLEMENTED, rolling-versus-frozen UNANSWERED.20 partial8/0/1 and19 bounded functional10/0/1 accepted. Numerical OneShot/new-dataset/HTTPS-parent approvals remain unanswered; notifications are not consent.

## Previous status — round-5 documentation checkpoint (historical)

**Retirement HTTP ALREADY PASS; legacy/new iframe transport remains partial.** Actual authorized
EN/SK GET **303 canonical redirect** and **all four native Accept-HTML POSTs 410 / no Location /
exact localized copy PASS**; do not keep that gate falsely pending. Clone legacy revocation and
preservation proof remains valid. Old/new snippets, unauthorized-host and mounted-disable browser
transport still require the 19-case execution; no current runtime inference from guards/build.
[Round 4 HTTP](../working/ui-runtime-verification-round4.md) ·
[Acceptance audit](../working/ticket-acceptance-audit.md#22--retire-organization-embed-setup-preserve-restricted-placements).

No full acceptance sign-off. Historical **1,041 complete PASS predates final fixes**;
**177 is superseded OLD static inventory, not executed**. No current full SQL/browser/test
collection or execution. New full-unit ownership template/native smoke remains unexecuted;
final inventory only after all source release, including the pending 21st PG file.
[Current disposition and all shared gates](../working/implementation-progress.md#latest-evidence-disposition--round-5-pass-current-full-checks-and-e2e-unexecuted) ·
[Browser-ownership template](../working/full-unit-browser-ownership.md).
Original requirements/history below are preserved; no all-23 acceptance or mandatory
native-speaker gate is introduced.

### Previous status snapshot — historical, superseded above

#### Previous dispatch status (not current)

**Legacy revocation real-PG PASS; LOCAL schema ready; runtime pending. No full acceptance sign-off.**

- **Evidence:** Clone 14 PG embed cases include usable-before/denied-after legacy disable, stale/foreign/unauthorized guards and immutable config/status event; shared mock/auth counts not additive.
- **Remaining gates:** LOCAL 0022 applied preserving old restrictions/generations; old snippets/legacy disable and no-placement/ordinary-settings runtime, locales/full checks. New isolated mounted-disable E2E delivered, not executed; final safety review BLOCKED.
- **Shared verification:** Original LOCAL 0022 now **APPLIED / SCHEMA_READY YES** with old
  rows/ledger/history preserved. 0006 provenance unresolved; exception ONLY this local 0022,
  no staging/production/future waiver. Replay fix independently **48 PASS / 9 files / 0 skip**;
  same-copy Chromium serial warm/cold **98 PASS / 36 files**, not a full integrated rerun.
  Historical **997 tests: 987 PASS / 10 FAIL / 0 skip** remains recorded; no full-green claim.
  Localization **wf_2acb3226ef18 COMPLETED** (residual-copy/lint gates open), safety review
  **aebeb76c-84b1-4f7 BLOCKED**; bounded fixer **161b4807-18af-44b** active,
  **23 harness mock guards PASS only / NO E2E execution authorization**.
  Browser/auth unowned; normal/non-English smoke and full tests/build/Cloudflare/E2E remain.
- [Current matrix](../working/implementation-progress.md) ·
  [LOCAL application proof](../working/local-migration-application.md) ·
  [Replay review](../working/participant-replay-review.md) ·
  [Full-suite history and serial Chromium follow-up](../working/full-unit-isolated-verification.md).

### Prior status history — superseded by the latest status above

## Current implementation status — first round-3 update

**Latest incremental status (supersedes earlier pending-fix wording below):** Legacy disable/rotation without broadening independently FIX CONFIRMED (shared review139 pass/15 DB skipped); owner27 focused pass/14 DB excluded plus SSR type fix. Real DB lifecycle still BLOCKED; exact-domain/source/old-snippet/browser gates remain.

**Schema-ready NO; 0022 NOT applied.** Local executor `6ef2e750` blocked before ANY writes: historical 0006 applied `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940` versus HEAD `f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20`, matching timestamp. History investigator d5ec found no matching Git blob; compatibility unresolved. No history/ledger waiver. [Application precheck](../working/local-migration-application.md).

**Implemented new-mode/legacy split; confirmed revocation regression assigned.** No full acceptance sign-off.

- **Evidence:** Shared iframe 63 focused; historical organization controls retired, new mode avoids org gate, legacy restrictions retained; generated migration only verified in disposable DB.
- **Remaining acceptance gates:** Verify legacy iframe remains usable then disabled/denied after correction; independent SQL review/application authorization, no-placement denial, old snippets and ordinary settings runtime/locales.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Configuration simplification · **Decision:** Removal requested; migration behavior unspecified

## Problem and final direction

Organization-level embedding setup, identity definitions and organization rules add a second control
layer above conversation iframe creation. Remove that organization-wide setup surface and its gating
model. Embedding should be available by explicitly creating an iframe for a conversation: if none
has been created, there is no iframe to use.

This does not remove iframe functionality, ordinary organization identity/name/logo settings, or the
explicit exact-domain authorization required for each iframe in ticket 16. Simplifying where setup
lives must not become a global permission to embed from arbitrary hosts.

## Acceptance checks

- Organization navigation no longer leads administrators through a separate embed setup/identity/rules workflow.
- Creating a per-conversation iframe does not require enabling an organization-wide embedding switch first.
- A conversation with no explicitly created iframe has no usable iframe placement by default.
- Per-conversation creation still requires its allowed domains and source, and produces the intended snippet.
- Ordinary organization settings and unrelated source/member management remain available.
- Inspect existing placements and inherited settings before defining compatibility or migration behavior;
  do not destructively delete placements just to remove the controls.

Testing old snippets and ensuring unauthorized origins remain denied are **editorial regression/security
checks**. A migration plan must preserve intended restrictions rather than translating the removed
organization toggle into an unrestricted per-conversation default.

## Supporting evidence

- **R2 32:47–33:25, cues [617](../sources/recording-2.md#cue-617)–[629](../sources/recording-2.md#cue-629):**
  [Video](../watch.html?recording=2&t=1967.12). Cue 625: “pokud ho vytvoříš, tak funguje.”
  The following cues explain absence when none exists and removal of organization embedding,
  identity definitions and rules.
- The [04:30 screenshot](../evidence/r2-04m30s.jpg) shows an organization-embedding-disabled
  banner blocking placement startup, corroborating the extra gate. It does not establish a migration policy.

## Handoff

Follow [shared implementation boundaries](../IMPLEMENTATION.md). Coordinate
[16](16-iframe-domain-security.md) and [17](17-iframe-source-and-description.md) before removing
configuration that currently feeds placement authorization. Inspect repository dependencies and existing
records first. The full retired-control inventory and legacy-placement transition remain implementation
questions; the recording authorizes UI/model simplification, not blanket deletion of historical data.
