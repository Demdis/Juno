# 07 — Configure, run and inspect Analysis before saving a report

## Latest status — REALAPP07 PARTIAL, 2026-10-19

**12 actual PASS / 0 actual FAIL / 4 BLOCKED DEPENDENCY; NOT implementation accepted.**
Normal Root5184 owner/scoped-viewer UI, canonical HTTP/data and source ownership review only.
Source/answer/weight/output configuration, reload preservation without auto-Run, empty whole-cohort
UI/model, viewer reads and actual forbidden Run403, foreign read403 and restoration passed.
No owner Run, successful trusted result, focused Save dialog or durable exact-config save occurred.

Run creates a durable pending request consumable by the shared Python reconciler. UI/SSR supplies
no verified backend target/readiness flag; parent must separately release the exact known LOCAL
execution target before any owner request. Independently, B has only3 historical votes/1 aggregate
participant, insufficient for the documented successful clustering thresholds; no trusted successful
same-B result appears in permitted history. Local-target approval alone does not resolve that gate.

**07-S01 resolved SOURCE-only:** c830 moves the exact existing AggregateCardOutput conditional
before groups/table after metadata/tabs, same branch/props/wrappers. Independent read-only review
found no blockers; AST/order/byte-equivalence/format/whitespace PASS. ESLint UNEXECUTED (reported
parser issue, no repair). Parent accepts source fix only; populated runtime remains blocked and
12/0/4 counts unchanged. No fabricated result. [Source proof](../working/analysis-card-output-order-fix.md).

Final Themis1/EN, grants0,103 conversations/13 members; full conversation (including updatedAt),
members, cards/C answers/all6 opinion payloads equal06 postfix baseline. Temporary viewer grant and
revoke/auth audits retained; no global DB-unchanged claim. Browser CLOSED/Root UP/all leases RELEASED.
Tool-output privacy-filtering mistakes are disclosed in the report; raw artifacts remain private.
No08, suite retry, package manager, SQL, provider, worker startup or job execution.

[Actual cases, request IDs, readiness and source-vs-service proof](../working/acceptance-07-analysis-flow.md)
· [Canonical current acceptance matrix](../working/acceptance-test-matrix.md).

## Previous status — released fixes; actual verification in progress (historical)

**Publisher FIX CONFIRMED; LOCAL schema ready; UI acceptance pending. No full acceptance sign-off.**

- **Evidence:** Independent 16 real-PG PASS incl. three publisher paths and Python/SQL rollback/bookkeeping; whole worker 98 PASS/15 opt-in skips, separate runs. Prior workspace/mount evidence retained.
- **Remaining gates:** LOCAL 0022 applied/schema-ready; now verify worker-backed configure → run → inspect → save, latest aggregate mount and saved config consistency; nonvoter decision, localization and final full checks.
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

**Publisher FIX CONFIRMED; LOCAL schema ready; UI acceptance pending. No full acceptance sign-off.**

- **Evidence:** Independent 16 real-PG PASS incl. three publisher paths and Python/SQL rollback/bookkeeping; whole worker 98 PASS/15 opt-in skips, separate runs. Prior workspace/mount evidence retained.
- **Remaining gates:** LOCAL 0022 applied/schema-ready; now verify worker-backed configure → run → inspect → save, latest aggregate mount and saved config consistency; nonvoter decision, localization and final full checks.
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

**Implemented; save integration mounted; aggregate mount untested.** No full acceptance sign-off.

- **Evidence:** Workspace owner: 29 server + 1 Chromium (shared 07/08/12); save dialog mounted; trusted-run readCardOutputs authorization; per-actor index stable in isolated SQL verification.
- **Remaining acceptance gates:** Test latest conditional aggregate mount (view.run + data.cardOutputs), configure/run/inspect/save against worker/DB; Verify delegated owner `c6dad7fa-ff30-490` corrects both dialogs' publication guidance with regression coverage; whole-data nonvoter decision; localization.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Analysis workflow · **Decision:** Confirmed final direction; earlier merge superseded

## Problem and final direction

Analysis currently resembles report output while configuration is entangled with report creation.
Keep **Analysis and Reports separate**: Analysis is the exploratory workspace; Reports manages saved
results. Configure inputs first, explicitly run, inspect the filtered output, then save the existing
built configuration as a named report. The save dialog is not another input editor.

The delete-Analysis/merge-into-Reports proposal at 17:51 is superseded by the agreement at 24:38
and the final recap. “Instant feedback” does not require backend recomputation on every keystroke.

## Acceptance checks

- Analysis exposes exploratory source/cohort criteria, weights and opinion selections before the run action;
  special-card answer filters belong alongside the other input modifiers.
- With no cohort filters selected, run against the whole eligible, authorized conversation dataset;
  do not require a source selection or treat the empty filter set as an empty cohort.
- Running produces an identifiable analyzed/filtered result below the controls. Special-card result
  distributions appear above groups rather than being rigidly relegated to the bottom.
- Save Analysis as Report is available between the configuration/run region and result. It carries
  the built input configuration into a focused dialog, without input-filter reconfiguration.
- That dialog edits name, public/private visibility and output-card selection; saving adds the report
  to the separate Reports list.
- **Editorial inference:** exercise configure → run → inspect → save end to end and verify that the
  saved configuration matches the inspected run, not unrelated defaults or another analyst's state.

## Supporting evidence

- **R1 24:38–27:32, cues 453–524:** [Transcript](../sources/recording-1.md#cue-453) · [Video](../watch.html?recording=1&t=1478).
  Separates experimentation, execution, naming and saved-list management.
- **R1 54:51–55:11, cues 1040–1047:** [Transcript](../sources/recording-1.md#cue-1040) · [Video](../watch.html?recording=1&t=3291).
  No-filter whole-data baseline; this does not imply automatic recomputation.
- **R1 01:06:09–01:08:18, cues 1263–1311:** [Transcript](../sources/recording-1.md#cue-1263) · [Video](../watch.html?recording=1&t=3969).
  Final controls/run/result ordering, cards above groups and inherited save configuration.
- Short verbatim quote, [cue 1299](../sources/recording-1.md#cue-1299): “Zoberím tú konfiguraciu, čo mám,”

## Boundaries / dependencies

Coordinate isolated/shareable state with [08](08-shareable-isolated-analysis-state.md), saved-list
management with [09](09-named-report-management.md), output selection with
[10](10-opt-in-report-card-output.md), and cohort semantics with [11](11-cohort-consistent-card-results.md).
Snapshot/revision freshness and treatment of changed-but-not-rerun inputs remain open. Do not mandate
new automatic reports or hardcoded tab reordering. Follow the shared [implementation guide](../IMPLEMENTATION.md).
