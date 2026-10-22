# 12 — Preserve cohort context in analysis and report drilldowns

## Latest status — REALAPP12 BLOCKED DEPENDENCY, no populated result

**0 new PASS / 0 FAIL / 1 BLOCKED DEPENDENCY.** Fresh normal B Explore document/data200 confirms runs[]/workspace{}/output[]; no populated computed-result links to click. Group/opinion/context counts/list limits/return-matched-parameters/copied-result-link cases unavailable.08 ordinary opinion-detail return reused explicitly nonadditively, NOT computed-result proof. Source workspace/run-loader boundaries separate, not actual context-link acceptance. No forged IDs/run/request/dialog or mutation. Explicit new-data/executor approval unanswered. [Current12 exact scope](../working/acceptance-12-analysis-drilldowns.md). No full acceptance; parent alone decides unrelated13.

Shared09→12 final: all8 canonical preservation payloads entry/exit equal and deep-equal08 final;103 conversations/13 members/all6 opinion states/cards/C2answers/settings/members preserved. Themis1EN/auth unchanged, workspace{}/output[]/runs[], grants0/original assignment untouched, browser CLOSED/RootUP/all leases RELEASED.44 bounded logs,0 warnings/500+/Explore POSTs;8 automatic telemetry POST204. Initial helper SyntaxWarning capture exception disclosed in current reports, no runtime/identity/secret values. Explicit data/executor approval unanswered; parent decides13.

## Previous implementation status — first round-3 update (historical)

**Implemented bounded context flow; review/runtime incomplete.** No full acceptance sign-off.

- **Evidence:** Shared workspace 29 server + 1 Chromium; trusted-run output reads authorized.
- **Remaining acceptance gates:** Test canonical versus filtered versus saved counts/context, detail return with full URL state and privacy; latest aggregate mount integration untested; no promise of every deep drilldown; locales.
- **Current ledger:** [implementation progress](../working/implementation-progress.md) supersedes older status notes; see [round-3 independent reviews](../working/implementation-reviews-round3.md), [runtime evidence](../working/ui-runtime-verification.md) and [migration verification](../working/migration-integration.md). Counts are scoped runs, not additive totals. Original requirements and evidence below remain unchanged.

**Type:** Analytical detail / navigation · **Decision:** Confirmed semantics; presentation open

## Problem and final direction

An opinion or special-card detail opened from filtered Analysis must not silently become the
canonical whole-conversation screen. Identical-looking details with different response counts are
misleading unless the filtered context is explicit. Preserve the active cohort, its counts and the
originating configuration through drilldown and return; retain independent canonical details for
whole-conversation administration.

A dialog is repeatedly preferred, particularly for report detail, but the exact dialog-versus-scoped-
subpage presentation is not settled. Implement the semantic boundary rather than treating one
presentation suggestion as a complete design specification.

## Acceptance checks

These checks govern **drilldowns that are provided**, not a commitment to build every possible deep
card detail in the first iteration. Confirm initial summary-only versus detailed card visualization,
especially in saved/public reports; deeper filtered detail is explicitly debated at R1 01:02:50–01:03:00,
[cues 1184–1186](../sources/recording-1.md#cue-1184), and stamped-report visualization is left a separate
question at 01:07:10–01:07:16, [cues 1286–1287](../sources/recording-1.md#cue-1286).

- Opening opinion or card detail from an analysis result uses that analysis's selected cohort and
  shows counts consistent with its parent result, not whole-conversation totals.
- Detail identifies the filtered/report context; canonical administration detail remains explicitly
  whole-conversation and independently reachable.
- Returning to Analysis retains the originating URL/configuration, including filters, weights and
  output selections, rather than rebuilding defaults.
- Saved/public report drilldowns remain scoped to the report's selected data and do not expose
  configuration controls or offer unrestricted exploratory editing.
- No new participant fields or public named-respondent exposure is introduced by reusing internal details.
- **Editorial inference:** compare canonical, filtered-analysis and saved-report detail for a fixture
  with different totals; verify context labels, totals and return behavior under each authorized access path.

## Supporting evidence

- **R1 40:42–41:25, cues 787–799:** [Transcript](../sources/recording-1.md#cue-787) · [Video](../watch.html?recording=1&t=2442).
  Detail/back navigation must not lose exploratory configuration.
- **R1 58:08–01:04:56, cues 1109–1234:** [Transcript](../sources/recording-1.md#cue-1109) · [Video](../watch.html?recording=1&t=3488).
  Source-filtered detail, public-report dialog, canonical-versus-analysis counts and context discussion.
  Short verbatim quote, [cue 1109](../sources/recording-1.md#cue-1109):
  “spraví si filter, máš dva zdroje, dár si iba jeden.”
- **R1 01:03:00–01:03:14, cues 1187–1191:** [Transcript](../sources/recording-1.md#cue-1187) · [Video](../watch.html?recording=1&t=3780).
  Additional participant/detail information is not being solved now.

## Boundaries / dependencies

Depends on [08](08-shareable-isolated-analysis-state.md)'s state restoration and
[11](11-cohort-consistent-card-results.md)'s cohort semantics. Coordinate output eligibility with
[10](10-opt-in-report-card-output.md) and canonical card access with
[13](13-consolidate-special-card-results.md). Confirm precise initial drilldown content and saved-report
visualization; do not remove canonical details to avoid this distinction. Use the shared
[implementation guide](../IMPLEMENTATION.md).
