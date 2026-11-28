# Dynamic and saved cohort analysis

**Status:** Implementation plan; not yet implemented
**Last updated:** 2026-08-15

This document defines the planned organization-administration workflow for running clustering against a
dynamically selected subset of one conversation. It extends the canonical clustering contract in
[analysis-clustering.md](./analysis-clustering.md) without allowing exploratory analysis to affect the
participant voting flow.

## Product model

Juno has two analysis products that share one execution engine:

1. **Canonical conversation analysis** uses all effective clustering input, refreshes in response to
   conversation mutations, has one active conversation publication, and may influence participant
   statement selection.
2. **Cohort analysis** evaluates a saved or draft filter against one conversation, runs immediately or
   according to a refresh policy, and is visible only in organization administration. It never changes
   the canonical publication or participant statement selection.

A cohort analysis begins as a durable draft. Clicking **Run analysis** freezes the current definition
and creates a run immediately. A successful draft run remains available after navigation and may be
named and saved later. Cleanup policy may expire old drafts, failed runs, and superseded results.

A saved analysis remains dynamic: every refresh reevaluates its filter against current authoritative
organization data at a server-recorded evaluation time. Past runs remain reproducible from their
frozen input and output artifacts.

The first release is restricted to exactly one conversation per analysis. Cross-conversation
clustering is not implied by organization-scoped imported participant identities and requires a
separate algorithm and privacy design.

## Invariants

- Canonical and cohort analyses may share job, attempt, artifact, validation, and projection
  infrastructure, but they have separate request semantics and publication pointers.
- Only a canonical result may be referenced by `conversation_analysis_publication`.
- Cohort results are private organization-administration data and never enter the participant result
  repository.
- Every run freezes its definition revision, normalized filter, algorithm version, validated options,
  evaluation time, privacy-policy version, and exact input snapshot.
- Editing a definition never mutates a completed run or result.
- Saving a draft uses the server-frozen definition associated with the run, not potentially changed
  browser state.
- A manual or automatic refresh creates a new run. It never overwrites an existing artifact.
- The browser submits a versioned declarative filter, never SQL, artifact keys, trusted organization IDs, or
  an authoritative participant set.
- Python receives only the minimum pseudonymous clustering input and cannot read organization Postgres or activate a
  result.
- Juno validates worker output before making it visible.
- Minimum cohort and cluster sizes are enforced before results are returned, not only in the UI.

## User workflows

### Build and run a draft

1. An authorized administrator selects one conversation.
2. The builder loads only filter dimensions available for that conversation and caller.
3. The administrator combines participant provenance, imported metadata, and time filters.
4. Juno validates the draft and returns privacy-safe estimated participant, vote, and statement
   counts.
5. The administrator selects supported options, initially automatic or a fixed cluster count.
6. **Run analysis** creates a durable draft definition and pending run in one organization Postgres operation.
7. Juno triggers Hatchet immediately after commit. A reconciler repairs failed dispatch.
8. The run page displays queued, running, insufficient-data, failed, cancelled, or completed state.
9. A completed result can be inspected, rerun, deleted when eligible, or saved with a name.

### Save and refresh

Saving gives the draft a name and enables definition management. The administrator can:

- edit the definition, producing a new immutable revision;
- run a manual refresh immediately;
- choose a validated automatic refresh policy;
- inspect run history and the latest successful result;
- archive the analysis; and
- delete eligible historical runs according to retention rules.

A failed or insufficient-data refresh does not replace the latest successful result.

### Automatic refresh

Automatic refresh is delivered after manual runs are stable. Initial policies should be bounded
presets rather than arbitrary cron expressions:

- daily or weekly; or
- when relevant input is dirty, no more often than a configured interval.

Rolling time windows also become due as time advances even if no vote changes. A scheduled Juno
reconciler claims due definitions and creates at most one run per definition and refresh slot. Cohort
refresh does not use or modify the canonical five-second vote window.

## Filter contract

Filters use a strict discriminated schema with an explicit version. The exact TypeScript contract
will live in a shared server module and have matching fixtures for Python workflow validation.

A representative v1 request is:

```json
{
	"schemaVersion": 1,
	"participant": {
		"sourceTouch": {
			"sourceIds": ["source_123"]
		},
		"importedMetadata": [
			{
				"fieldId": "region",
				"operator": "equals",
				"value": "north"
			}
		]
	},
	"votes": {
		"castAt": {
			"mode": "absolute",
			"from": "2026-01-01T00:00:00.000Z",
			"until": "2026-03-31T23:59:59.999Z"
		}
	}
}
```

V1 should use a constrained top-level AND model. Arbitrary nested Boolean expressions can be added in
another filter-schema version if demonstrated use cases justify their complexity.

### Required semantics

- **Participant source touch** selects a canonical merged participant when that participant or any
  merged alias has touched a selected source through first-entry attribution, an accepted card/vote
  submission's provenance, or a participant-authored statement's provenance.
- Source touch is a participant-membership predicate, not a vote-row predicate. After membership is
  resolved, the run includes all effective votes from selected participants, including votes with a
  different source or no source. Voting on a statement authored through a selected source does not by
  itself select that voter.
- **Channel touch** (`channels`) uses the same three provenance paths and the channel snapshotted on
  each record. With sources also selected, the selected source and selected channel must be on the
  same record, so "source A via channel X" never matches a participant who arrived through source A
  on another channel and channel X under another source. Channels are free text; the builder offers
  only channels recorded in the conversation.
- Historical source evidence remains evidence even if the source is later disabled, a statement is
  moderated, or the corresponding vote is invalidated. Invalidated votes remain excluded from the
  clustering matrix.
- Participant merges are resolved before source evidence is combined and before votes are exported.
- **Vote time** filters accepted effective votes by `cast_at`; it does not mean participant entry
  time.
- **Participant entry time**, if added, is a separate predicate.
- Imported metadata is resolved through the organization-scoped external-participant pairing.
- Rolling windows are evaluated relative to the run's server-recorded `evaluatedAt` in UTC.
- Participant merges are resolved before filter evaluation and snapshot export.
- Invalidated votes are excluded from clustering input.

Juno canonicalizes ordering and empty clauses before hashing. Validation rejects unknown fields,
unsupported versions, cross-tenant identifiers, unavailable dimensions, excessive predicate counts,
oversized selected-ID lists, invalid ranges, and filters the caller is not authorized to use.

Conversation source attribution and immutable submission/statement provenance are implemented.
Imported external participant metadata remains a separate prerequisite. The builder should obtain
capabilities from the server and omit unavailable dimensions rather than accepting definitions it
cannot evaluate.

## Algorithm options

The browser may choose only options exposed by the selected active
`analysis_algorithm_version`. Juno and Python both validate them.

V1 exposes:

```text
cluster count: automatic | 2 | 3 | 4
statement weights: zero or more unique statement IDs with a finite weight greater than zero and at most 10
```

An omitted statement has weight `1.0`. Weighting preserves the legacy Themis behavior: PCA is fitted
on the ordinary imputed vote matrix, selected statement contributions are multiplied in both fitted
components before projection, and K-means receives the resulting weighted coordinates. Weighting does
not alter raw votes, sparse-input rules, imputation, agreement counts, percentages, consensus, or
polarization metrics.

Arbitrary Python settings are prohibited. Reference-center reuse should be deferred until it can be
restricted to a compatible prior result from the same analysis and algorithm contract.

Options are normalized and hashed independently of the algorithm version. This allows two runs over
the same conversation input and algorithm implementation to remain distinct when their filters or
options differ.

## Persistence plan

The exact Drizzle names may be refined during implementation, but the following domain relationships
are required.

### Analysis definitions and revisions

Add an organization-owned cohort definition table:

```text
cohort_analysis
- id
- organization_id
- conversation_id
- lifecycle                 draft | saved | archived
- name nullable             required when saved
- description nullable
- current_revision
- refresh_mode              manual | automatic
- refresh_policy_json nullable
- next_refresh_at nullable
- dirty_since nullable
- latest_result_id nullable
- created_by_user_id
- updated_by_user_id
- created_at
- updated_at
- archived_at nullable
```

Add immutable revisions:

```text
cohort_analysis_revision
- organization_id
- conversation_id
- cohort_analysis_id
- revision
- filter_schema_version
- filter_json
- filter_sha256
- algorithm_version_id
- algorithm_options_json
- algorithm_options_sha256
- created_by_user_id
- created_at
```

A draft is durable but subject to short retention. Saving changes lifecycle and retention; it does not
rewrite the revision used by an existing run.

### Runs

Generalize the existing analysis execution records or add a shared run parent so every job has an
explicit purpose:

```text
purpose: canonical | cohort
```

A cohort run additionally records:

```text
cohort_analysis_id
cohort_analysis_revision
run_kind                  preview | manual-refresh | automatic-refresh | retry
requested_by_user_id nullable
idempotency_key
filter_sha256
algorithm_options_sha256
evaluated_at
expires_at nullable
```

Canonical run identity remains based on conversation input and algorithm publication generation.
Cohort run identity must include the definition revision and complete run-specification hash:

```text
organization
+ conversation
+ cohort definition
+ definition revision
+ analysis input version
+ algorithm version
+ run specification hash
```

`runSpecificationHash` covers normalized filter, algorithm options, evaluation semantics, and privacy
policy. Preview submission also has a random opaque run ID, allowing an authorized user to rerun an
identical specification intentionally.

SQLite uniqueness must use separate partial indexes for canonical and cohort shapes rather than
relying on nullable columns in one composite unique index. Check constraints enforce the valid shape
for each purpose.

### Requests and dispatch intent

Keep `conversation_analysis_request` exclusively for canonical five-second coalescing. Cohort runs
are explicit durable dispatch intent: inserting a pending cohort run is the outbox record.

A cohort run transitions:

```text
pending -> dispatched -> running -> succeeded
                               |-> insufficient-data
                               |-> failed
                               |-> cancelled
succeeded/failed/cancelled -> deleting -> deleted
```

A post-commit dispatch failure leaves the run pending. Reconciliation scans pending runs and safely
retries the idempotent Hatchet trigger.

### Results and publication

Result projections may remain in the shared result-scoped tables if the schema guarantees their
parent result purpose and every read begins at an authorized publication. Alternatively, a shared
parent with purpose-specific canonical/cohort result tables may be used if SQLite foreign-key checks
cannot enforce that guarantee cleanly. Do not duplicate attempt, artifact, checksum, and projection
logic merely to obtain naming separation.

Add a cohort publication pointer keyed by the definition:

```text
cohort_analysis_publication
- organization_id
- conversation_id
- cohort_analysis_id
- active_result_id
- revision
- published_at
- updated_at
```

Database constraints or triggers must guarantee that:

- a conversation publication points only to a canonical result for the same conversation;
- a cohort publication points only to a cohort result for the same definition and conversation; and
- a draft result cannot enter the canonical publication path.

A successful draft may retain a ready result without a publication pointer. Saving it can atomically
associate the definition and establish its first cohort publication after rechecking validation and
retention state.

### Versioning and dirty input

`conversation.analysis_input_version` remains the cutoff for effective votes, invalidations, and
participant merges. Mutations that affect cohort membership, such as source attribution, imported
pairing, or filterable metadata, must also make dependent cohort definitions dirty.

Implementation should separate:

- advancing analysis-relevant conversation state;
- requesting canonical recomputation; and
- marking matching cohort definitions dirty.

Not every cohort-dimension change needs to rerun canonical clustering. Every completed run's immutable
snapshot and manifest remain the reproduction authority.

## Artifact contracts

Use server-derived keys that cannot collide with canonical runs:

```text
analysis/{organizationId}/{conversationId}/cohort/{analysisId}/runs/{runId}/input.ndjson
analysis/{organizationId}/{conversationId}/cohort/{analysisId}/runs/{runId}/input-manifest.json
analysis/{organizationId}/{conversationId}/cohort/{analysisId}/runs/{runId}/attempts/{attemptId}/result.json
analysis/{organizationId}/{conversationId}/cohort/{analysisId}/runs/{runId}/attempts/{attemptId}/result-manifest.json
analysis/{organizationId}/{conversationId}/cohort/{analysisId}/runs/{runId}/attempts/{attemptId}/diagnostics.json
```

The input manifest extends the canonical manifest with:

```text
purpose
runId
cohortAnalysisId
cohortAnalysisRevision
filterSchemaVersion
filterSha256
algorithmOptionsSha256
evaluatedAt
privacyPolicyVersion
membershipSha256
```

The snapshot contains only effective matching votes with pseudonymous participant and statement IDs.
Raw source keys, imported external IDs, retained metadata, emails, and membership records are not sent
to Python.

The flat numerical result contract can be shared with canonical clustering. Its envelope must bind the
result to the purpose, run, frozen specification hashes, attempt, and exact input manifest. Canonical
and cohort validators reject each other's envelopes.

## Hatchet and worker requirements

Cohort analysis depends on the orchestration foundation that is still missing for canonical
clustering.

### Immediate dispatch

Creating a run follows this sequence:

1. Authorize and validate the request.
2. Freeze the definition revision and create the pending run plus private organization event in one
   transaction.
3. Commit organization Postgres before contacting Hatchet.
4. Trigger Hatchet immediately with the run ID as idempotency key.
5. Mark it dispatched with compare-and-set semantics.
6. Leave it pending on trigger failure so reconciliation can retry.

The Hatchet payload contains only an opaque run reference. It does not carry trusted filters,
organization IDs, versions, or object keys.

### Shared workflow

The common workflow remains:

```text
claim -> snapshot -> compute -> store -> validate -> stage -> activate -> complete
```

Purpose-specific behavior occurs at snapshot and activation:

- canonical snapshot exports all effective canonical input and activates the conversation pointer;
- cohort snapshot evaluates the frozen filter and activates only the cohort pointer;
- an unsaved draft stages or retains a ready private result but has no active pointer.

The worker receives a leased attempt and fencing capability. Duplicate triggers, retries, lease
expiry, cancellation, and stale completion must be safe. A stale attempt cannot stage, activate, or
replace a newer cohort result.

Use a per-definition concurrency key for cohort runs. The initial overlap policy is **cancel newest**
when another run for the same definition is active; the UI can retry after the active run completes.
Runs for different definitions may execute concurrently subject to organization quotas.

### Internal API

Juno needs authenticated internal operations for:

- claim and lease renewal;
- exact snapshot export;
- short-lived access to exact artifact keys;
- artifact registration and checksum verification;
- result validation;
- bounded projection staging;
- purpose-specific activation;
- completion, failure, and cancellation.

The internal API derives tenant, conversation, specification, versions, and object keys from the
claimed run. Separate service credentials are used for web-to-Hatchet dispatch, Python callbacks,
reconciliation, and operators.

### Progress and UI status

Hatchet owns detailed task history. organization Postgres stores product-visible run state, safe error details, timestamps,
and coarse progress phase. The admin UI reads organization Postgres through request-bound repositories; it does not call
Hatchet directly.

Remote queries may refresh status while the run page is open. Initial page state is server-loaded and
does not depend on a client `$effect`. A browser subscription is optional later if operational data
shows polling is inadequate.

## Authorization, audit, and privacy

Existing organization permissions include `analysis:read`, `analysis:run`, `report:read|edit`, and
`participantData:read|export`. Before implementation, decide whether definition editing and cleanup
need separate `analysis:manage` and `analysis:delete` actions; the recommended role policy is:

- owners/admins: read, run, manage, and delete;
- organization or conversation viewers: read privacy-safe saved results only;
- moderators: read privacy-safe results, with exact identity access still controlled separately;
- participants: no administration analysis access.

`analysis:read` never implies imported metadata or participant identity access. Building a filter over
private imported dimensions, viewing exact assignments, or exporting identity-bearing data also
requires the corresponding `participantData` permission.

Repository and internal-service methods are the authorization boundary. Layout flags only control
navigation. Every read is scoped to the trusted organization and conversation.

Private organization events record draft creation/run, save, definition edit, refresh-policy change,
manual refresh, archive, and cleanup request/completion. Events and operational logs contain hashes
and safe counts rather than imported IDs, raw sensitive filter values, signed URLs, credentials, or
fencing tokens.

Before returning a result, Juno applies a versioned privacy policy:

- minimum selected-cohort size;
- minimum displayed cluster size;
- small-cell suppression;
- omission of participant IDs by default;
- privacy-safe aggregate or density projections for ordinary readers; and
- private, non-cacheable responses.

## Administration pages

Add these organization-level routes:

```text
/o/[organizationSlug]/admin/analysis
/o/[organizationSlug]/admin/analysis/new
/o/[organizationSlug]/admin/analysis/runs/[runId]
/o/[organizationSlug]/admin/analysis/[analysisId]
```

Responsibilities:

- **Analysis index:** saved definitions, latest status, recent drafts, retained previews, failures, and
  cleanup entry.
- **New analysis:** conversation selector, capability-aware filter builder, estimate, algorithm
  options, and immediate run action.
- **Run detail:** status/progress, safe failure or insufficient-data explanation, stored result,
  rerun/delete controls, and save/name action for drafts.
- **Saved analysis detail:** definition and revision, latest result, history, manual refresh, automatic
  refresh settings, edit, archive, and eligible-run cleanup.

The conversation report page remains a report surface. It can show canonical results and link to the
analysis builder preselected for that conversation, but it should not own the main builder or job
management UI.

Add an Analysis item to the organization-admin sidebar when the caller can read analysis. Use
`+page.server.ts` for initial data and ordinary form actions for save, refresh, policy, archive, and
cleanup mutations. Use colocated remote queries/commands for dynamic estimates and run-status checks,
with strict input schemas and independent repository authorization.

## Repository boundaries

Create a request-bound cohort-analysis repository rather than adding raw organization Postgres access to routes or the
canonical participant-result repository. Its user-facing operations include:

```text
listAnalyses
listAvailableFilterDimensions
estimateCohort
createDraftRun
getRun
getPrivacySafeResult
saveDraft
updateDefinition
requestManualRefresh
setRefreshPolicy
archiveAnalysis
cancelRun
listCleanupCandidates
requestCleanup
```

Worker claim, snapshot, artifact, staging, activation, and completion operations belong to a separate
internal analysis service. Canonical participant reads in
`src/lib/server/repositories/analysis-results.ts` must continue to begin at the canonical conversation
publication pointer and must never accept an arbitrary cohort result ID.

## Retention and cleanup

Initial configurable defaults should distinguish:

- pending/running drafts abandoned beyond their operational timeout;
- failed and cancelled runs retained briefly for diagnosis;
- successful unsaved drafts retained for a moderate review window;
- latest saved results protected from cleanup;
- saved history retained according to organization policy; and
- pinned milestone/final results protected.

Cleanup is asynchronous and idempotent:

1. claim an eligible run with a cleanup lease;
2. recheck that it is not active, latest, pinned, or required for rollback;
3. delete stored artifacts;
4. remove result projections in bounded batches;
5. remove or tombstone result, attempt, and artifact metadata; and
6. record completion.

If object deletion fails, retain metadata and retry. The admin page shows eligibility, age, status,
and stored size and supports confirmed individual or bulk cleanup.

## Delivery plan

### Phase 0 — contracts and decisions

- Finalize filter v1, run-purpose shapes, hashes, privacy thresholds, retention defaults, and overlap
  policy.
- Update `analysis.schema.ts` design and artifact manifests before implementing either worker.
- Add shared TypeScript/Python contract fixtures.

### Phase 1 — provenance prerequisites

- Conversation sources, first-touch attribution, and accepted submission/participant-statement
  provenance are implemented.
- Preserve those provenance paths in historical imports and source-touch cohort snapshots.
- Implement external participants, imports, pairing, retained metadata definitions, and audited reset.
- Advance/dirty analysis state for source, pairing, metadata, and participant-merge changes.

The builder may ship earlier with only currently available dimensions, but source/import controls
cannot ship before these data paths are authoritative.

### Phase 2 — persistence, ACL, and repositories

- Add definition/revision/run/publication persistence and migration.
- Generalize job/result identity and enforce canonical/cohort pointer shapes.
- Add permissions, audit events, request-bound repositories, idempotent run creation, and cleanup
  eligibility.
- Keep Hatchet dispatch disabled while persistence tests are completed.

### Phase 3 — orchestration vertical slice

- Provision Hatchet Lite/PostgreSQL, environment bindings, and separate credentials.
- Implement dispatch, reconciliation, internal service authentication, claim leases, fencing,
  heartbeat, and a fixture/no-op workflow.
- Verify retries, duplicate delivery, stale attempts, and terminal callback repair.

### Phase 4 — snapshot, Python, and publication

- Integrate the tested version-cutoff source-touch snapshot into purpose-aware cohort runs.
- Integrate the tested multi-statement contribution weights into frozen run specifications and
  manifests.
- Implement manifest/result validation, bounded projections, privacy projection, and purpose-specific
  activation.
- Switch canonical live readers only after canonical publication is proven.

### Phase 5 — draft analysis UI

- Add navigation, index, builder, estimates, immediate run, status states, stored result, rerun, and
  cleanup.
- Ship behind a feature flag and organization quotas.

### Phase 6 — saved/manual analysis

- Add save/name, immutable revision editing, result history, latest-result compare-and-set, archive,
  and manual refresh.

### Phase 7 — automatic refresh

- Add dirty dependency tracking, bounded refresh presets, due-slot reconciliation, backoff, overlap
  handling, and automatic-failure visibility.

### Phase 8 — operational rollout

- Add dashboards, alerts, retention schedules, orphan reconciliation, backup/runbook coverage,
  throughput tests, and staged tenant rollout.

## Verification requirements

### Persistence and isolation

- Cross-organization, cross-conversation, source, imported-record, run, and result identifiers are
  rejected.
- Definition edits create revisions; completed runs remain unchanged.
- Duplicate submission or Hatchet delivery cannot create duplicate domain work.
- No cohort code can update `conversation_analysis_publication`.
- A failed/insufficient refresh cannot replace the latest successful result.

### Contracts and algorithm

- TypeScript and Python accept and reject the same filter, manifest, options, and result fixtures.
- Canonical JSON hashes are stable.
- Canonical and cohort result envelopes cannot be interchanged.
- Automatic and fixed cluster counts are deterministic for identical snapshots.
- Filtered insufficient-data behavior is explicit and product-safe.
- Numerical regression fixtures preserve the Themis behavior before algorithm changes are introduced.

### Workflow and failure handling

- Dispatch failure remains recoverable from organization Postgres.
- Expired or cancelled fencing capabilities cannot stage or activate.
- Worker death and retry cannot expose partial projections.
- Checksum, identity, cardinality, finite-number, and privacy validation failures reject results.
- Cleanup safely retries partial database/artifact failures.
- Automatic refresh creates at most one run per due slot.

### ACL and privacy

- Owners/admins can run and manage according to policy; viewers cannot run.
- Conversation grants do not expose another conversation or organization-wide draft inventory.
- Analysis read access without participant-data access cannot reveal imported metadata or exact
  assignments.
- Small cohorts and clusters are suppressed consistently.
- Logs, events, URLs, and browser responses contain no raw tokens, signed object URLs, imported IDs,
  or hidden filter metadata.

### UI and performance

- End-to-end tests cover estimate, immediate run, reload during execution, all terminal states, stored
  result, save, edit, manual refresh, automatic policy, archive, and cleanup.
- Canonical participant selection remains unchanged while cohort jobs run.
- Load tests cover maximum supported matrices, concurrent organizations, projection batch sizes,
  refresh storms, and cleanup throughput.

## Decisions to confirm before Phase 1

The plan uses recommended defaults so implementation can be estimated, but these product choices need
explicit confirmation:

1. Minimum selected cohort and displayed cluster sizes.
2. Which imported metadata field types are filterable and whether sensitive fields can ever be used.
3. Whether viewers may read saved privacy-safe analyses or only admins/owners may access them.
4. Per-organization concurrent-run, matrix-size, duration, and storage quotas.
5. Default retention for successful drafts, failed runs, and saved history.
6. Whether automatic v1 offers fixed cadence, dirty-data refresh, or both.
7. Whether closed conversations may refresh and whether archived conversations force automatic
   refresh off.
8. Whether result v1 needs only aggregate clusters/statements or also an authorized exact-participant
   view/export.
