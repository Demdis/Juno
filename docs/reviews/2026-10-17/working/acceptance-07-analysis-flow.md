# REALAPP07 — Analysis configure / run / inspect / save

## Latest disposition — PARTIAL, not implementation accepted

Actual bounded Root5184 application cases, 2026-10-18 23:59:58–2026-10-19 00:05:27 UTC:
**12 PASS / 0 FAIL / 4 BLOCKED DEPENDENCY**. These are UI/HTTP/configuration/security cases,
**not** a successful analysis pipeline. The separate result-ordering source finding 07-S01 is now resolved by the c830 one-block move,
independently reviewed read-only with no blockers; populated-result runtime remains unverified.

Only B `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable` was configured.
Foreign F `/o/demdis/admin/conversations/round2-unassigned-control-disposable/report` was read
only to test scope denial. No ticket08 matrix, drilldown, other-conversation search, dummy result,
provider probe or owner Run request. No report was saved, published or created.

Read AGENTS, development/frontend/access/conversation-administration/conversation-reports,
analysis-clustering, browser-automation skill, full ticket07, canonical acceptance matrix and06
postfix report. Existing Node24.22 + installed tsx directly ran `scripts/dev-cli.ts` with
`JUNO_URL=http://localhost:5184` and installed agent-browser on PATH. No shell dev-cli wrapper,
package manager, SQL, service startup, Native SDK, private execution harness, source modification,
source capture, suite/build/retry or commit. Historical tests remain separate, not added here.

## Safety/readiness handoff — source proof versus actual service proof

### Owning path, reviewed before any Run request

Repository-root-relative source references below are source locations, not report destinations:

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/+page.server.ts`
   independently requires conversation `report:read`, then reads canonical publication. Actual
   canonical UI is preparing; this is not a backend-ready indicator.
2. `report/explore/+page.server.ts` resolves request-bound organization context. GET loads
   authorized run history and options, validates URL workspace, and does **not** request execution.
   `ExploratoryAnalysisForm.svelte` updates validated shallow URL draft state; output changes can
   invalidate read data. No automatic recompute on input/change. No mutable draft repository is
   called in this path. Actual initial/final `runs:[]` and canonical workspace `{}` corroborate it.
3. POST `?/run` parses source/weight/answer fields, checks output cards through
   `repository.listReportFilterFlowCards`, then calls `exploratoryAnalyses.requestRun`.
   `src/lib/server/repositories/organizations.ts:1017` checks `report:edit` before reading cards;
   `conversation-exploratory-analyses.ts` checks the same permission **before** validation or write.
4. `requestRun` normalizes configuration, freezes conversation input/vote cutoffs and atomically
   inserts a **pending durable exploratory run** plus typed
   `conversation.analysis.exploratory-run-requested` event. Empty filters are allowed. This is a
   real job request even though that method does not itself make an HTTP Hatchet call.
5. `services/analysis-worker/src/analysis_worker/worker.py` registers the
   `conversation-exploratory-analysis` workflow and starts a shared reconciliation thread.
   `reconcile_once` handles canonical windows, report windows, **and every eligible exploratory
   run**, not just B. `persist.py:list_eligible_exploratory_runs` selects pending/dispatched runs;
   `process_exploratory_run` claims one, loads frozen cohort, runs numerical analysis and writes
   job/attempt/artifact/result/attachment. `_connect` uses `ORGANIZATION_DATABASE_URL`; worker
   bootstrap may load its own config. No config values were inspected by QA.
6. The generic TypeScript canonical dispatcher in `src/lib/server/analysis/dispatch.ts` can trigger
   Hatchet, but is **not called by this exploratory repository request method**. Do not conflate
   that canonical dispatch configuration with proof of an available exploratory execution target.
7. Run-page `run.remote.ts` status reads and `ExploratoryAnalysisRun.svelte` poll/invalidate while
   pending. Save uses `reports/reports.remote.ts:saveAnalysisAsReport` →
   `conversation-reports.ts:createReportFromExploratoryRun`: edit guard first, trusted scoped
   run lookup, nonexpired/succeeded/schema/hash checks, frozen configuration copied server-side.
   This is source proof, not an exercised Save request.

### What is actually known

- **UI Run exists and is enabled** for owner; no missing/disabled/unconfigured explanation is
  rendered. Do not report it as disabled. Canonical SSR metadata exposes no verified backend-ready
  flag, worker identity, execution target, or local-only assurance. Dev mode/token presence cannot
  certify the target. No availability request/network configuration probe was made.
- B's actual canonical report is absent/preparing; authorized recent exploratory history is empty
  before and after configuration. **No existing trusted successful B result is available in these
  permitted application reads.** No other103 conversations were searched for results.
- Public docs describe Hatchet + Python reconciliation. Some older conversation-reports prose
  rejects empty exploratory config and postpones Save; current source/UI implement empty whole-data
  baseline and Save. Ticket07's final requirements govern, not stale prose.
- There is a second, independent **input sufficiency gate**: B retains only3 historical votes and
  one aggregate voting participant. The documented numerical pipeline drops participants with
  fewer than6 votes, then requires at least3 eligible participants and2 statements. With this
  unchanged fixture, releasing a local target alone does **not** establish that B can produce a
  successful trusted result. No opinions/votes/answers were fabricated to meet thresholds.

**Exact next gate:** parent must separately approve the exact known LOCAL execution target and
its scope before any owner Run/durable request. A shared reconciler can consume unrelated pending
work and must not simply be started. For successful Run→inspect→save, parent must additionally
resolve B's insufficient inputs within an expressly approved data policy, or supply an already
trusted successful same-B run through the owning application boundary. Current permission forbids
changing B's votes/participants/opinions. No implied startup/enqueue/provider permission follows
from this handoff. No wait/poll/sleep pending a release; safe work is finished and leases released.

## Actual bounded cases

| ID | Expected | Actual evidence / outcome | Status |
| --- | --- | --- | --- |
| 07-01 | Analysis separate from Reports; authorized canonical GET | Normal owner navigation exposes distinct Analysis `/report` and Reports `/reports`; canonical document200 and preparing UI. No result inferred. `canonical-snapshot.txt`, initial request IDs below. | PASS |
| 07-02 | Initial Explore read must not automatically run | Normal Explore link; settled controls, fresh document200/data200 with only data nodes, `runs:[]`, workspace config `{}`/output[]; no owner Run POST in bounded logs. `explore-baseline.json`. | PASS |
| 07-03 | Source/cohort modifier before Run, safely configurable | Source search through visible search box, then an existing authorized source checkbox selected. Shallow workspace/server validated one source; no source record changed. `source-settled.txt`, `config-before-reload.json`. | PASS |
| 07-04 | Special-card answer modifiers before Run | Add answer condition offers both active QA cards and archived C. Selected active card1 and Alpha; serialized workspace contains its actual card/value condition. No question answer submitted. `condition-selected.txt`, config capture. | PASS |
| 07-05 | Opinion selections and weights before Run | Visible Add statements dialog contains exactly the2 published options, not denied/draft inventory. Selected retained QA05-B (#5), chose3× and added; visible weight3 and canonical validated statement ID/weight. No opinion mutation. `weight-before-add.txt`, `config-snapshot.txt`. | PASS |
| 07-06 | Output-card selection distinct from cohort inputs | Selected actual card1 output checkbox independently from answer condition; validated `outputCardIds` includes exactly retained card1. It is not a participant answer or recomputation. Config captures. | PASS |
| 07-07 | Config-only edit survives reload without run | Fresh serialized state before/after normal reload has same source/weight/condition/output; normal form entries exactly equal, data200/all-data nodes; runs remain0. `config-before-reload.json`, `config-after-reload.json`. | PASS |
| 07-08 | Empty filters visibly mean whole eligible cohort, not nobody | Baseline copy: “No source filter: include the whole eligible dataset unless answer conditions narrow it.” Validated baseline `{}` and restored `{}`/output[]; Run enabled. This passes UI/model semantics only, NOT a calculated population. | PASS |
| 07-09 | Scoped viewer can read analysis without mutation controls | Temporarily granted existing Round2 Scoped participant B viewer through normal Access UI only. Canonical document200/data200; Explore200/data200, `canEdit:false`, configurationOptions:null, runs0, Run/Save absent. `scoped-analysis.json`, `scoped-explore.json`. | PASS |
| 07-10 | Legitimate forbidden Run denied before executor | Under viewer, submitted empty FormData (legitimate owner's baseline form payload; no fake IDs) to actual Explore action. Reviewed edit guard precedes executor. Actual **HTTP403/type:error**, exact permission message; no owner Run. `scoped-run-denied.json`. | PASS |
| 07-11 | B viewer grant cannot read F analysis | F document **403**; data outer200 contains canonical error403 nodes, not successful access. `foreign-analysis.json`. | PASS |
| 07-12 | Restore baseline, grants and fixtures; close browser | Owner restored; normal Revoke then reload has no Revoke controls. Bare Explore canonical `{}`/output[]/runs0. EN-only B settings and entire conversation including updatedAt, members, active/historical cards, C answers/summary and all6 opinion payloads exactly equal06 postfix canonical captures.103 conversations/13 members. Browser close completed, Root final200. | PASS |
| 07-13 | Actual explicit Run yields identifiable successful result | Owner request withheld by safety gate; exact execution target/readiness unknown and B inputs insufficient for documented successful clustering. No service proof, progress transition or failed/ready run asserted. | BLOCKED DEPENDENCY |
| 07-14 | Inspected run output below controls, distributions above groups | No trusted B result to render.07-S01 resolved SOURCE-only below; populated UI placement NOT tested. | BLOCKED DEPENDENCY |
| 07-15 | Save dialog placement/focused fields and exact inspected-config save | Save is not mounted without a ready result, so no forced opening. Name/visibility/output-only source exists; no actual dialog or durable save/list proof. Cannot certify against defaults, changed draft or another analyst. | BLOCKED DEPENDENCY |
| 07-16 | Legitimate forbidden Save request with trusted run payload | No real B run ID exists from which to generate the Save command legitimately without an owner job. No UUID fabrication or remote-wire reverse engineering. Guard is source-reviewed only. | BLOCKED DEPENDENCY |

Counts above are16 cases,12 PASS/0 FAIL/4 BLOCKED. Source observations below are not extra runtime
cases, and neither historical publisher tests nor source guard tests are added to these counts.

## Separate source finding — 07-S01 resolved statically; actual result pending

The original source placed special-card distributions below groups/table. The c830 one-block move
now puts `AggregateCardOutput` **before groups/table, after metadata/tabs**, in the same successful
selected-report branch. Its exact `view === 'run' && data.cardOutputs` guard, props and wrappers are
unchanged. Independent read-only review found no blockers. Svelte AST/order, byte-equivalence,
format and whitespace checks PASS; ESLint UNEXECUTED because of the reported parser-resolution
issue (no repair). See [bounded source proof](analysis-card-output-order-fix.md).
Parent accepts the SOURCE fix only, not full07. Counts remain12 PASS/0 FAIL/4 BLOCKED, and07-14
still requires a trusted approved real result; no synthetic result or owner Run is authorized.

Save source is mounted between config and result when resultReady. Its dialog contains name,
visibility and output cards only. Server copies the scoped successful run configuration with hash
verification, not current draft fields. These favorable **source** facts do not pass07-15. In
particular changed-but-not-rerun draft warning/inspection consistency is not certified.

## HTTP and safe request correlation

| Operation | Actual outcome / safe request ID |
| --- | --- |
| Owner canonical Analysis | GET200 `02253bb0-5748-45d7-8885-3b816a898f78` |
| Initial Explore link | GET200 `8cfd2b3a-df77-402c-8623-96e543a46769` |
| Fresh baseline document/data | GET200 `e33bd0bc-9ac1-446b-8200-3b9319831260`, `34c4f339-1d8f-43db-b96c-a5ca32b03f2b`; data decoded all-data nodes |
| Config read / reload | GET200 `a1057627-0a19-446c-bf57-eed5192c06fc`, `76c75422-7219-4e36-8bb9-611d5bc34c72` |
| Normal viewer grant | POST200 `4069b7d1-c8c0-44e7-96a3-eac757410788`; actual viewer canonical reads independently establish success |
| Scoped canonical / Explore | GET200 `8c35ddca-bf06-41a6-a18a-8f1cf1d2c089`, `1764b5e7-5cc3-44d2-8ada-f78ac3e79a99` |
| Forbidden viewer Run | POST403 `67e7cb4e-2a1a-4b24-910d-36b1f7319e19`, response type:error/permission message |
| F document / data | GET403 `de10b583-edad-4038-9cd7-207125feeb12`; outer200/error403 data `c9d86148-c771-40dc-9f97-44f7d463a79b` |
| Normal revoke | POST200 `e7dde82a-4a48-4273-8f61-2dd6fd40f058`; fresh no-Revoke DOM and unchanged member roles |
| Final restored workspace | GET200 `b63176b0-e55a-42e7-aa57-dbcdf533e693`, canonical empty configuration/runs |

Normal unified logs filtered since23:59:58Z, cap3000: **61 records /50 server /11 client /0 runtime**,
cap not reached; **zero observed server/client warn/error or HTTP500+**. Bounded only, not global
health. The initial30-minute capture hit3000 and includes earlier runtime diagnostics; it is not
used to claim the07 window clean. Two early CLI captures were unsettled prior-page snapshots;
settled snapshots were separately captured. One eval lacked async wrapper and failed syntactically
before fetch; corrected using ordinary CLI eval, not counted as an app failure.

## Preservation, private artifacts and release

Private directory **`/Users/beowulf/code/demdis/juno/.dev/acceptance-sequential-07/`**, created
0700 under umask077; all files0600 from creation, final audit true. Raw DOM/HTTP/data/logs contain
identities and must not be published. `preservation-private.json` and decoded `preserved-0.json`
through `preserved-7.json` retain actual canonical reads. Comparison against
`/Users/beowulf/code/demdis/juno/.dev/acceptance-06-postfix/preservation-canonical-private.json`
proves exact equality for members, full conversation including updatedAt, both active cards,
historical cards, C answers/summary and all6 statements. Do not copy raw files into public review.

**Tool-output safety limitation:** an initial unfiltered sidebar snapshot exposed an account email
in tool output, and an incorrectly shaped comparison-summary extraction later printed private
canonical identity/content fields. These were output-filtering mistakes, not app disclosures or
credential inspection. No such values are reproduced in this report; no password, cookie, private
key, DSN or secret configuration was read. This run cannot claim perfect compliance with the
requested no-email-output rule. Subsequent summaries are explicitly bounded to safe fields.

Final actual preservation:103 conversations/13 members; B6 opinions =2 published/3 denied/1 draft,
3 votes/1 aggregate participant; QA05 subset states and bodies unchanged. Cards
`d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` and `b0040e72-b9dc-43a0-9b57-e70f2aa3f356`
remain active at visible steps2/3; C `1232556a-b896-4923-a927-65bd366c51c2` archived,
First2/Second0/blank0, exact rows unchanged. Membership roles exact; no global-role/member/assignment
mutation. Original ambassador assignment was not edited; assignment/global-user detail was not
independently re-audited as a new matrix. No settings, lifecycle, opinion, vote, answer, report,
publication or source mutation. One temporary viewer grant + revoke and authentication audit remain.
Normal reads may retain view state; no assertion of globally unchanged DB or zero persisted rows.
No analysis draft row/run ID was created by these observed configuration paths.

Final saved auth **themis_user_1**, owner, EN; B grants0, browser **CLOSED**, Root5184 **UP**
(final `/__dev/users` HTTP200). **ALL runtime/browser/auth/CLI/documentation leases RELEASED.**
Only07 report/matrix row/latest ticket status updated. No08 work.06 remains parent-accepted scoped
7/0/1 PARTIAL (historical8/1/3 untouched; exact3/1/search NOT APPLICABLE). No all23/full-suite PASS.
