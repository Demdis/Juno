# 09 — Manage saved reports as a compact named list

## Latest status — REALAPP09 PARTIAL, bounded actual read-only QA

**2 PASS / 0 FAIL / 1 BLOCKED DEPENDENCY.** Owner Reports document/data200 and compact empty list without inline editor/note fields; actual Analysis-entrypoint click200/preparing. Canonical B reports[] verified fresh. Named rows/open/copy/edit/delete/stable URL/name-versus-private-note/public DTO require trusted successful result and real reports, unavailable. No new reports/runs/jobs or mutations. Pending explicit new-data/execution approval is not inferred from notifications. Source facts separate; no administrator one-report limit/history UI invented. [Current09 cases/private evidence](../working/acceptance-09-named-reports.md). Full acceptance not granted.

Shared09→12 final: all8 canonical preservation payloads entry/exit equal and deep-equal08 final;103 conversations/13 members/all6 opinion states/cards/C2answers/settings/members preserved. Themis1EN/auth unchanged, workspace{}/output[]/runs[], grants0/original assignment untouched, browser CLOSED/RootUP/all leases RELEASED.44 bounded logs,0 warnings/500+/Explore POSTs;8 automatic telemetry POST204. Initial helper SyntaxWarning capture exception disclosed in current reports, no runtime/identity/secret values. Explicit data/executor approval unanswered; parent decides13.

## Previous status — released fixes; actual verification in progress (historical)

**Publisher FIX CONFIRMED; LOCAL schema ready; UI pending. No full acceptance sign-off.**

- **Evidence:** Independent publisher 16 PASS; clone focused 34 PASS includes 11 actual-PG report cases (not additive). Legacy notes/locator/revision/event rollback covered; prior audit retained.
- **Remaining gates:** LOCAL 0022/defaults/catalog preservation verified; two-report create/edit/stable URL/delete and guidance runtime; history/refresh qualifications, localization and final checks.
- **Current shared state:** LOCAL 0022 **APPLIED / SCHEMA_READY YES**; historical 0006
  provenance unresolved, exception ONLY this local migration. Replay independently 48 PASS/9 files;
  publisher independently 16 real-PG PASS; scopes overlap, never sum.
  Residual localization copy + two flow lint findings **fixed/released**: 220 added IDs/1,320
  entries incl. 34 Account, 1,633 English unique IDs; parity across 200 available catalogs
  (four development catalogs intentionally baseline-absent). Fresh compile/check 0 errors/4 baseline
  warnings, 17 server tests and scoped lint/format PASS. Native-human wording unreviewed is a
  quality caveat, not a new external approval gate.
- **Verification ACTIVE, not PASS:** 6b848e7d full server + Chromium SERIAL on fresh private copy/two
  owned DBs, unchanged default 15s; historical **997 / 987 PASS / 10 FAIL / 0 skip** preserved.
  **47e2b183 sole saved CLI/auth/browser owner** on 5184, GO for English/Slovak lang,
  settings real POST hold/failure/retry/no-JS and new-schema runtime; focus/AX not certified.
  Expected full-suite and round-3 runtime reports pending.
- **E2E APPROVED / AUTHORIZED / RUNNING:** edac0e71 independent safety review resolves both old
  blockers for reviewed hashes; 31 native/copy + mock guards PASS, three CJS style-lint errors
  disclosed. Coordinator authorized ONE local run; executor 0318475e uses exact two gates +
  `pnpm test:e2e`, no args/retries; private build/new owned DBs only. No result yet, including
  six authored placement cases; OS/Wrangler/cleanup/build proof pending. No staging/production/shared
  data permission. Cloudflare is **preflight only**, suites not run/config precedence not fully proved.
- [Current matrix and gates](../working/implementation-progress.md) ·
  [Localization POSTFIX](../working/localization-finalization.md) ·
  [Settings review](../working/settings-pending-review.md) ·
  [Final safety review](../working/e2e-final-safety-review.md) ·
  [Worker format provenance](../working/worker-format-provenance.md).

### Previous status snapshot — historical, superseded above

#### Previous dispatch status (not current)

**Publisher FIX CONFIRMED; LOCAL schema ready; UI pending. No full acceptance sign-off.**

- **Evidence:** Independent publisher 16 PASS; clone focused 34 PASS includes 11 actual-PG report cases (not additive). Legacy notes/locator/revision/event rollback covered; prior audit retained.
- **Remaining gates:** LOCAL 0022/defaults/catalog preservation verified; two-report create/edit/stable URL/delete and guidance runtime; history/refresh qualifications, localization and final checks.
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

## Critical current testing gate — real transaction failure

**BLOCKED — REAL PostgreSQL publisher atomicity defect (10 PASS / 2 FAIL).** Both persist.process_exploratory_run and process_report_window catch a Python exception after projection inserts/before READY, then failure-bookkeeping commit persists a staging analysis_result + four card outputs; independent observer confirmed. SQL-trigger error rolls back but failure handler raises InFailedSqlTransaction. This is **not evidence of ready/public pointer advance**. Fix delegated to `f5041f35-4afb-49a`; author fix, independent real-PG retest and full-worker retest pending. Tickets 07/09/10/11 remain blocked; earlier 92 offline/mocked worker passes do not supersede this failure.

[Actual PostgreSQL regression report](../working/frozen-cohort-postgres-verification.md). Real-PG passing coverage: source/answer intersection, alias dedup, unchanged voter seed, sparse participant denominator, frozen labels despite live edits, two-connection repeatable read, optional-card isolation, scoped FKs/CASCADE/RESTRICT. All three owned fresh databases dropped with disposal proof; no original writes.

Independent integration tester72 second pass **pnpm check PASS: 0 errors / 4 existing warnings**; 91 focused server tests in seven files (37 redactor/Sentry + 4 aggregate SSR + 25 real-plugin HTTP/API + 25 invitation repository/remote/panel), separate five authorizer units and one canonical-tab cohort Chromium regression passed. Counts overlap owner runs, not cumulative. First five type errors/three focused failures preserved as history, now fixed for rerun scope. Full suite/build/E2E not executed. [Second independent integration pass](../working/integrated-checks.md). Remaining original browser/privacy/localization/product acceptance still required; populated DB migration blocked, schema-ready NO.

## Current implementation status — first round-3 update

**Implemented; independent review has accepted P2.** No full acceptance sign-off.

- **Evidence:** Core 15 focused tests; DB suite blocked by missing columns, not established regression; round-3 report review 22 server tests; presentation audit 49 tests.
- **Remaining acceptance gates:** Verify delegated owner `c6dad7fa-ff30-490` corrects both dialogs' publication guidance with regression coverage; authorized migration then two-report create/edit/stable URL/delete runtime; SQL event constraint application, locales/final checks. History referent/refresh questions remain qualified.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Report management · **Decision:** Confirmed; exact history trigger uncertain

## Problem and final direction

Reports combines an inline creation form, internal notes and bulky configuration/editing areas.
Replace internal note with a useful report name/title and center this tab on a compact saved-report
list. Analysis builds the configuration before saving; Reports is not a second exploratory editor.
Small edits should not force delete/recreate and replacement of a distributed stable URL.

## Acceptance checks

- Saved reports are identifiable by name/title, not a separate redundant internal-note field.
- Each entry offers open, copy link, lightweight edit and delete, retaining existing useful visibility,
  status/readiness and revision information without expanding a full editor inline.
- Editing a name or other agreed lightweight parameter retains the report's stable URL.
- **Clarification needed, not a confirmed new history feature:** the final recap favors a dialog for
  a clicked control, possibly history or editing. Identify that control with the reviewer before
  adding/moving history UI; do not leave an entire editor expanded in the compact list.
- Administrators can manage multiple reports; do not import the separate ambassador one-report limit.
- **Editorial inference:** create two reports via Analysis, edit one, and verify its copied URL still
  resolves to that report while the other entry remains unchanged; check delete through existing safeguards.

## Supporting evidence

- **R1 19:32–20:56, cues 360–382:** [Transcript](../sources/recording-1.md#cue-360) · [Video](../watch.html?recording=1&t=1172).
  Name instead of note; compact entries and useful metadata/actions.
- **R1 22:51–23:08, cues 423–426:** [Transcript](../sources/recording-1.md#cue-423) · [Video](../watch.html?recording=1&t=1371).
  Named-list/open/copy/edit direction repeated.
- **R1 26:51–27:28, cues 510–522:** [Transcript](../sources/recording-1.md#cue-510) · [Video](../watch.html?recording=1&t=1611).
  Quick edit and objection to changed links after recreation.
- **R1 01:08:19–01:08:50, cues 1312–1321:** [Transcript](../sources/recording-1.md#cue-1312) · [Video](../watch.html?recording=1&t=4099).
  Final list/actions recap with an ambiguous history/edit-dialog referent. Short verbatim quote, [cue 1319](../sources/recording-1.md#cue-1319):
  “Já to klikně, tak prostě otvorí taky dialog.”
- [Inspected frame, 01:08:35](../evidence/r1-68m35s.jpg): inline create/note controls and verbose report entry;
  it does not resolve the history trigger.

## Boundaries / dependencies

Saving the built analysis belongs to [07](07-analysis-configure-run-save.md); output selection to
[10](10-opt-in-report-card-output.md). Confirm legacy-note migration, blank-name policy, editable
source/ambassador parameters and revision/regeneration semantics. Quick changes to source/ambassador
parameters are explicitly requested at cues 513–515; preserve that request while confirming its exact
scope in the final saved-report model. Resolve whether saving freezes data, configuration or a run
revision, and what later edits refresh; no new lifetime-immutable-snapshot policy is inferred. Earlier edit was not explicitly revoked by the final delete recap.
See the shared [implementation guide](../IMPLEMENTATION.md).
