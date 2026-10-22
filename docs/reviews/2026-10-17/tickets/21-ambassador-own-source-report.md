# 21 — Offer an on-demand, shareable ambassador own-source report

## Latest status — REALAPP21 sequential read-only verification

**2 PASS /0 FAIL /4 BLOCKED — CURRENT PARTIAL. Publication remains KNOWN UNIMPLEMENTED / PRODUCT-GATED.** No unexpected runtime defect; no application source/copy change and no publication acceptance.

- Fresh existing assigned-ambassador overview, actor-derived own source and reload200 pass only as prerequisites. Actual surface has1 conversation tab,0 My report links/buttons,0 forms/selects/comboboxes; no live own-source report preview or placeholder. Two ordinary canonical whole-conversation report links are not a restricted standalone report and were not clicked.
- Own canonical summary0 participants/0 valid votes/0 participant statements versus overall7/3/3; this is summary evidence, **not report cohort math/privacy acceptance**. No recognized own-preview filter handler, no fabricated forgery/query/DOM proof.
- Source preflight established read-only existing load/page before entry; actual reload window0 nontelemetry writes. Not a global/all-source job-absence claim. No Create/Publish/Save/requestRun or report/job created.
- Four blockers: missing deliberate own-report entry/live preview; ready source-filtered numerical/filter/privacy proof; standalone publication/sharing with unanswered rolling-versus-frozen choice; implemented per-ambassador/conversation uniqueness/concurrency/lifecycle. Last two remain known product/implementation gates, not newly discovered runtime regressions.
- Parent accepts20's available8/0/1, still PARTIAL.16–18 mounted/legacy/stored-provenance/numerical gaps remain; OneShot/new dataset UNAPPROVED. Notifications are not consent. No product semantics chosen.
- All10 complete canonical payloads byte-equal entry and20 final;103 conversations/13 members/165 sources/3 iframes/7 opinions2Published5Denied0Draft/cards/C/settings/roles/grants0/original assignment preserved. Final Themis1EN/original viewport/browser CLOSED/Root5184UP/all leases RELEASED;22 not started. Tool-side technical diagnostic-output deviation and capped logs disclosed in the report.

Canonical actual evidence: [acceptance-21-own-report.md](../working/acceptance-21-own-report.md).

## Original implementation status — first round-3 update (preserved)

**Publication unimplemented; blocked on product decision.** No full acceptance sign-off.

- **Evidence:** No verified own-source publication implementation/acceptance evidence.
- **Remaining acceptance gates:** User must choose rolling versus frozen report semantics; then delegate trusted own-source preview/publication, per-ambassador/conversation uniqueness/concurrency, sharing/privacy and runtime/localization tests. Do not apply limit to admin reports.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Restricted reporting workflow · **Decision:** Requested; tab favored, final labels open

## Problem and final direction

An ambassador needs a report of their own contribution without exposing the administrative analysis
editor or automatically computing a report for every source. Add an on-demand My report/new-report
entry, with a tab favored in the later discussion. Show a live own-source preview and allow creation/
publication of a standalone shareable report, not a link requiring recipients to enter administration.

The source is fixed to the ambassador's own source. There are no arbitrary filters or configuration
editing, and at most one such report **per ambassador within a conversation**. This restricted path is distinct from
ticket 09's unrestricted administrator report multiplicity.

## Acceptance checks

- An authorized ambassador can deliberately open the own-report entry and see their live source-filtered preview.
- The source cannot be changed to another source or the entire conversation; analysis configuration
  and arbitrary filter controls are unavailable.
- Creation/publication yields a standalone report link suitable for sharing outside the admin interface.
- Reopening the flow does not offer unlimited additional reports for the same ambassador/conversation.
- Merely adding a source or ambassador does not precompute a report for every source.

Concurrent duplicate creation and crafted source/filter submissions are **editorial regression/security
checks**. They operationalize the limit and scope rather than adding a recorded lifecycle policy.

## Supporting evidence

- **R2 27:19–29:44, cues [526](../sources/recording-2.md#cue-526)–[570](../sources/recording-2.md#cue-570):**
  [Video](../watch.html?recording=2&t=1639.84). Automatic generation and processing costs are debated.
- **R2 29:53–31:26, cues [574](../sources/recording-2.md#cue-574)–[604](../sources/recording-2.md#cue-604):**
  [Video](../watch.html?recording=2&t=1793.92). Later direction favors a tab, live preview,
  no editing, standalone sharing and one report. Cue 590: “vytvořit len jeden report.”

## Handoff

Use [shared implementation boundaries](../IMPLEMENTATION.md) and the existing report repository/access
boundary. Depend on [18's provenance](18-preserve-distribution-provenance.md) and
[03's role-aware entry](03-role-aware-organization-overview.md); coordinate admin reporting with 09.
Exact update/recompute behavior after publication, share-link lifecycle, special-card visibility and
final tab/action names remain open. Do not silently choose snapshot versus continuously refreshed
publication from the word “live” alone.
