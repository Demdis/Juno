# Analysis and clustering persistence

**Status:** Target schema implemented; orchestration and Python worker not yet implemented
**Last updated:** 2026-08-15

This document defines the persistence contract between Juno, Hatchet, the future Python clustering
worker, D1, and R2. It is also the porting guide for moving the clustering behavior preserved under
`reference/themis-clustering/` into the deployed worker.

This contract currently describes the canonical conversation-wide result that may influence
participant voting. Dynamic draft and saved cohort analyses reuse the execution foundation but have
separate request and publication semantics; their implementation plan is defined in
[cohort-analysis.md](./cohort-analysis.md).

## Ownership boundaries

- Organization D1 owns votes, analysis input versions, durable processing intent, domain job/result
  metadata, the active publication pointer, and compact query projections.
- Hatchet PostgreSQL owns workflow runs, task scheduling, retries, and detailed execution history.
- R2 stores immutable input snapshots and complete output artifacts.
- The Python worker never receives D1 credentials and cannot directly make a result active.
- Juno's TypeScript data layer validates and publishes worker output.

The complete result is not reconstructed from D1 projections. R2 is the durable complete artifact;
D1 projections exist for fast product queries.

## Version model

`conversation.vote_version` advances for every accepted vote. `conversation.analysis_input_version`
advances for every mutation that changes effective clustering input, including accepted votes,
invalidations, and eventually participant-merge resolution.

A job identity is:

```text
organization + conversation + analysis input version + algorithm version + publication generation
```

The source vote version remains recorded for product display and debugging. It is not sufficient by
itself to reproduce input after invalidations or participant merges.

`vote_invalidation.analysis_input_version` records when an invalidation became effective. Existing
development rows migrated with version `0` are legacy/unversioned and must not be presented as
historically reproducible. Participant-merge processing must similarly record its conversation-level
analysis input version when that workflow is implemented.

## D1 tables

The Drizzle definitions live in
`src/lib/server/db/organization/analysis.schema.ts`.

### Scheduling and execution metadata

- `analysis_algorithm_version` records input/output contract versions, selection strategy version,
  worker image digest, configuration hash, and publication generation.
- `conversation_analysis_request` is the transactional analysis outbox and five-second coalescing
  state for a conversation.
- `analysis_job` is Juno's product-domain job identity and outcome. It does not duplicate Hatchet's
  task ledger.
- `analysis_job_attempt` stores only Juno claim leases and fencing-token hashes required to reject
  stale workers.
- `analysis_artifact` records immutable R2 keys, media/schema metadata, exact byte size, and SHA-256.
- `analysis_result` records one validated candidate result, aggregate counts, projection cardinality,
  and retention metadata.
- `conversation_analysis_publication` is the atomic pointer to the active result.

### Query projections

- `cluster_result_cluster` stores result-local cluster identity, display information, population, and
  center coordinates.
- `cluster_result_participant` stores one participant assignment and projection point per result.
- `cluster_result_statement` stores conversation-wide consensus, polarization, and global selection
  ranks.
- `cluster_result_cluster_statement` stores per-cluster vote aggregates, defining coefficients, and
  cluster-specific statement selection ranks.

All projection primary keys include `result_id`. A new result can therefore be staged in bounded D1
batches while readers continue using the old active result. Only the final
`conversation_analysis_publication.active_result_id` update makes the staged rows visible.

The older `conversation_cluster_state` and `participant_cluster_assignment` tables remain temporarily
for the current participant-flow prototype. They are not the worker persistence target and should be
removed after the live-state reader is switched to `conversation_analysis_publication` and the
result-scoped projections.

## Analysis purposes

The target execution foundation supports two isolated purposes:

- **canonical** analysis is conversation-wide, uses the five-second coalesced request, and may advance
  `conversation_analysis_publication`; and
- **cohort** analysis evaluates a frozen revision of a dynamic administrator filter, dispatches
  immediately or from its own refresh schedule, and may advance only its cohort publication pointer.

Canonical and cohort runs may share attempts, immutable artifacts, validation, and result-scoped
projection machinery only when schema constraints preserve those publication boundaries. Job
identity and R2 keys must include the purpose and complete run-specification identity before cohort
runs are implemented. A cohort result must never be accepted by participant-facing canonical reads.

## Requesting clustering

Every domain operation that changes effective clustering input uses
`requestConversationAnalysis(...)` from `src/lib/server/conversation-analysis-request.ts`. The helper
returns a Drizzle mutation that must be included in the same D1 batch as the domain write.

The conversation primary key and upsert implement the coalescing rules:

- an absent or idle request opens one fixed five-second window;
- another request keeps the existing window and eligibility time;
- target input/vote versions and request revision advance monotonically;
- a dispatched or processing request is not replaced by a concurrent window; and
- completion will open a follow-up window when its completed version trails the target version.

Production and development statement-vote writes plus rapid-voting invalidations use this helper
now. Draft statement creation and rejection do not trigger analysis because they do not enter the
effective clustering input. Participant merges, account-merge invalidations, manual retries,
conversation closure, statement archival, and algorithm upgrades must call the same helper when those
write paths are implemented. Publishing a new statement currently needs no recomputation because it
has no votes yet; its first accepted vote creates the request.

Hatchet dispatch is intentionally not connected yet. After a committed request, the current request
state is attached to the request-wide evlog event under `analysis`, including the window, revision,
target versions, eligibility time, and `hatchetDispatchConfigured: false`. Exercise voting locally and
inspect it with:

```sh
./dev-cli logs --expand
./dev-cli logs --route /o/demo/c/media-and-democracy --expand
```

This logging is temporary observability for validating coalescing; it does not replace the durable D1
request row.

## Fast next-statement query

The implemented query is
`createAnalysisResultRepository(...).findNextStatement(...)` in
`src/lib/server/repositories/analysis-results.ts`.

The participant-specific path is:

```text
conversation_analysis_publication primary key
  -> cluster_result_participant primary key
  -> cluster_result_cluster_statement next-rank index
  -> published, adaptive statement
  -> no existing participant vote
  -> ORDER BY selection_rank, statement_id
  -> LIMIT 1
```

The covering ranking index is:

```text
(
  organization_id,
  conversation_id,
  result_id,
  cluster_id,
  selection_rank,
  statement_id
)
```

Voting applies statement precedence in this order:

1. An unanswered statement or flow card configured at the participant's exact sequence position.
2. The active result's cluster-specific `selection_rank` for a clustered participant.
3. A random-looking unpositioned statement the participant has not answered.

The random fallback uses a deterministic participant-seeded offset over the indexed unpositioned,
unanswered statement set. Repeated state queries therefore return the same canonical card while the
candidate set is unchanged, while different participants receive different orderings. If no active
result, no participant assignment, or no remaining cluster-ranked candidate exists, the repository
returns `null` and the participant flow uses this fallback.

The cluster query never sorts floating-point coefficients during the request. The worker must emit
deterministic, unique integer ranks, using statement ID as the final tie-breaker.

An existing vote excludes a statement even when that vote was later invalidated. Invalidation removes
the vote from analysis input but does not rewind the participant's traversed card history.

`selection_score` remains available for explanation and diagnostics. `selection_rank` is the hot-path
query value. The ranking behavior is versioned by
`analysis_algorithm_version.selection_strategy_version`.

## Consensus, polarization, and projections

`cluster_result_statement.consensus_rank` supports a direct active-result consensus query.
`polarization_rank` supports the corresponding polarizing-statements query. The stored numerical
values preserve the evidence used to produce each rank:

- `mean_agreement_percentage`
- `consensus_points`
- `polarization_measurement`

Per-cluster display uses the defining coefficients on `cluster_result_cluster_statement`:

- `cluster_defining_pos_coefficient`
- `cluster_defining_neg_coefficient`
- `cluster_defining_skip_coefficient`

Projection displays use cluster center coordinates plus participant coordinates. Raw participant IDs
and unrestricted point sets are private. Participant-facing APIs may return the caller's own point,
cluster centers, and privacy-safe aggregates; public reports require suppression or anonymized density
projections.

## R2 keys

Keys are server-derived and immutable:

```text
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input.ndjson
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input-manifest.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result-manifest.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/diagnostics.json
```

Signed URLs are temporary capabilities and are never persisted. SHA-256 covers the exact stored bytes
and is the integrity authority; an R2 ETag is advisory metadata only.

### `input.ndjson`

UTF-8 NDJSON contains one effective vote per line, already filtered and identity-resolved by Juno:

```json
{
	"participantId": "participant_123",
	"statementId": "statement_456",
	"value": "agree",
	"castAt": "2026-08-15T12:00:00.000Z",
	"voteVersion": 1842
}
```

Invalidated votes are omitted. No email, member ID, imported external ID, or unnecessary participant
metadata is included.

### `input-manifest.json`

```json
{
	"schemaVersion": 1,
	"jobId": "job_123",
	"organizationId": "org_123",
	"conversationId": "conv_456",
	"analysisInputVersion": 1849,
	"sourceVoteVersion": 1842,
	"algorithmVersion": "2026-08-a",
	"selectionStrategyVersion": "cluster-rank/v1",
	"dataObjectKey": "analysis/org_123/conv_456/1849/2026-08-a/input.ndjson",
	"generatedAt": "2026-08-15T12:00:05.000Z",
	"byteSize": 428193,
	"sha256": "lowercase-hex-sha256",
	"counts": {
		"participants": 834,
		"statements": 62,
		"votes": 31840
	},
	"options": {
		"specificClusterCount": null,
		"referenceCenters": null
	}
}
```

Algorithm options and optional reference centers belong in the manifest rather than being repeated in
NDJSON records.

### `result.json`

The desired wire result uses flat arrays. This maps cleanly to bounded D1 projection batches and avoids
the nested, repeated center children used by the initial Themis-derived Pydantic contract.

```json
{
	"schemaVersion": 1,
	"jobId": "job_123",
	"attemptId": "attempt_456",
	"organizationId": "org_123",
	"conversationId": "conv_456",
	"analysisInputVersion": 1849,
	"sourceVoteVersion": 1842,
	"algorithmVersion": "2026-08-a",
	"selectionStrategyVersion": "cluster-rank/v1",
	"generatedAt": "2026-08-15T12:00:18.000Z",
	"summary": {
		"participantCount": 834,
		"participantsClustered": 801,
		"voteCount": 31840,
		"statementCount": 62,
		"lastVoteAt": "2026-08-15T12:00:02.000Z"
	},
	"clusters": [
		{
			"id": "A",
			"label": "Group A",
			"summary": null,
			"participantCount": 410,
			"centerX": -0.42,
			"centerY": 0.18
		}
	],
	"participants": [
		{
			"participantId": "participant_123",
			"clusterId": "A",
			"x": -0.38,
			"y": 0.21
		}
	],
	"statements": [
		{
			"statementId": "statement_456",
			"meanAgreementPercentage": 0.642,
			"consensusPoints": 18,
			"polarizationMeasurement": 0.47,
			"consensusRank": 1,
			"polarizationRank": 12,
			"globalSelectionScore": 0.81,
			"globalSelectionRank": 3
		}
	],
	"clusterStatements": [
		{
			"clusterId": "A",
			"statementId": "statement_456",
			"agreementCount": 302,
			"disagreementCount": 71,
			"skipCount": 12,
			"unseenCount": 25,
			"agreementPercentage": 0.8097,
			"clusterDefiningPosCoefficient": 1.42,
			"clusterDefiningNegCoefficient": -0.37,
			"clusterDefiningSkipCoefficient": 0.03,
			"selectionScore": 0.91,
			"selectionRank": 1
		}
	]
}
```

All numbers must be finite JSON numbers. Percentages are fractions in `[0, 1]`, matching the preserved
Themis algorithm. Cluster IDs are stable only inside one result; labels are display values.

### `result-manifest.json`

```json
{
	"schemaVersion": 1,
	"jobId": "job_123",
	"attemptId": "attempt_456",
	"analysisInputVersion": 1849,
	"sourceVoteVersion": 1842,
	"algorithmVersion": "2026-08-a",
	"workerImageDigest": "sha256:...",
	"resultObjectKey": "analysis/org_123/conv_456/1849/2026-08-a/attempts/attempt_456/result.json",
	"generatedAt": "2026-08-15T12:00:18.000Z",
	"byteSize": 1748214,
	"sha256": "lowercase-hex-sha256",
	"counts": {
		"clusters": 2,
		"participants": 801,
		"statements": 62,
		"clusterStatements": 124
	}
}
```

Juno validates the actual object size/hash, identity, schema version, referenced participant/statement
IDs, finite/ranged values, expected cardinalities, and privacy constraints before staging projections.

## Publication sequence

```text
Python writes attempt result and manifest to immutable R2 keys
  -> Juno validates the artifacts
  -> create analysis_result(status = staging)
  -> stage result-scoped projection rows in bounded idempotent batches
  -> verify projection counts against the manifest
  -> mark analysis_result ready
  -> atomically advance conversation_analysis_publication.active_result_id
  -> mark the previous result superseded
  -> invalidate caches
```

Readers always begin at the active pointer. Partial staging and stale worker attempts are invisible.

## History and retention

History has separate layers:

- Hatchet PostgreSQL keeps detailed operational workflow/task history according to Hatchet retention.
- D1 keeps domain job/result metadata and the active pointer.
- R2 keeps complete reproducible artifacts according to the result retention class.
- D1 projection rows are retained only while needed for active, rollback, or pinned results.

`analysis_result.retention_class` is one of `transient`, `standard`, `milestone`, or `final`.
`pinned_at`, `superseded_at`, and `delete_after` drive cleanup.

An initial policy should keep the active result, the previous result for a short rollback grace period,
and every pinned milestone/final result. Routine five-second projections should not remain in D1
forever. Their metadata and R2 artifacts may have a longer policy, while published reports and final
conversation results remain pinned for as long as the product requires reproducibility.

## Differences from Themis

The preserved Themis implementation used Celery/Redis and wrote directly through SQLAlchemy into
PostgreSQL tables. Juno deliberately changes the boundary:

| Themis                                             | Juno                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| Celery task and Redis debounce                     | Hatchet workflow plus D1 transactional request/outbox                          |
| Worker queries mutable PostgreSQL votes            | Juno exports immutable, version-cutoff R2 input                                |
| Python has direct database publication authority   | Python writes artifacts; Juno validates and publishes                          |
| Full result materialized only in relational tables | Complete result in R2 plus compact result-scoped D1 projections                |
| Current result inferred with `valid_till IS NULL`  | Explicit atomic `conversation_analysis_publication` pointer                    |
| Old child rows deleted when replacing results      | Result-scoped rows permit rollback/history; retention cleans them deliberately |
| No durable failure/job model                       | Hatchet execution state plus D1 product-domain job/result metadata             |
| Cluster name used as identity                      | Result-local `clusterId` is identity; label is display text                    |
| Nested centers contain participants/statements     | Flat wire arrays support validation and bounded projection writes              |
| Coefficients only                                  | Coefficients plus deterministic selection scores/ranks for fast voting queries |

When porting, preserve the numerical filtering, matrix imputation, PCA, K-means, cluster statistics,
and conversation metrics first. Add ranking as a separately versioned selection strategy and
regression-test the numerical fields against representative Themis fixtures before changing behavior.
