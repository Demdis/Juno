# Analysis and clustering persistence

**Status:** Local worker and core cross-layer workflow implemented; full workflow acceptance pending
**Last updated:** 2026-10-21

This document is the clustering runbook for the current local implementation: how a vote becomes a
stored result, what Python owns, and which Postgres tables to inspect. Source/cohort selection,
card-answer filters, and statement weights have local implemented paths; see
[cohort-analysis.md](./cohort-analysis.md) for design background, not a future-work status.

## Current scope and verification

[Conversation reports](./conversation-reports.md) and the final
[review decisions](./reviews/2026-10-17/DECISIONS.md) distinguish Analysis (configure → explicitly run →
inspect → save the server-resolved input configuration as a named report) from the separate compact
Reports list. Card-answer filters select inputs; per-report card outputs are independent, opt-in,
and excluded by default, including newly added cards. Name, visibility, and output-selection edits
retain stable report links and do not queue numerical reruns.

These paths are implemented on `main` but not yet released, and the fresh-run/save/publication journey
was verified locally on 2026-10-22; see the [review ledger](./reviews/2026-10-17/LEDGER.md).

Saved-report snapshot/freshness/regeneration and changed-but-not-rerun input behavior remain open
product decisions, as do nonvoter/missing-answer treatment, cards without answers, and unclustered
opinions. Frozen worker cutoffs and current inclusion/sparse-filter behavior describe mechanisms,
not final answers to those questions.

## How a run works

```text
Vote (or invalidation) in the same Postgres transaction
  → upsert conversation_analysis_request (5s coalescing window)
  → if this commit opened the window, Juno best-effort triggers Hatchet
       workflow conversation-analysis { organizationId, conversationId, windowId,
         eligibleAt, targetInputVersion, targetVoteVersion }
  → Python worker waits until eligibleAt, then reads the request row
  → loads votes with vote_version ≤ request.target_vote_version
       (omit invalidations that were effective at that input version)
  → runs Themis (sparse filters, PCA, k-means, coefficients, ranks)
  → writes job/attempt, artifact documents, projections, publication pointer
```

After a successful publication the worker best-effort notifies Juno at
`POST /api/internal/live/published`. The single Node web process invalidates the conversation's
publication topic on its generic live-update bus. Connected SvelteKit live queries then reload the
canonical projection from Postgres and yield personalized snapshots with anonymous points plus `me`
and the same publication's consensus / group-defining statements. Accepted votes similarly
invalidate the activity topic after commit. The bus transports no domain payloads.

Juno never sends the vote matrix through Hatchet. The payload is only identity plus the version
cutoff. At execution Python re-reads `conversation_analysis_request` so votes that arrived during
the five-second window are included, and votes after the cutoff are not.

Code:

- coalescing: `src/lib/server/conversation-analysis-request.ts`
- dispatch: `src/lib/server/analysis/dispatch.ts`
- worker: `services/analysis-worker/` (`algorithm.py` from Themis, `persist.py` for Postgres)

## Ownership boundaries

- Organization Postgres (`juno_organization`) owns votes, analysis versions, the request/outbox,
  domain jobs, raw artifact documents, query projections, and the active publication pointer.
- `juno_hatchet` on the same Postgres instance owns Hatchet workflow/task history. Hatchet is not
  given product-table credentials.
- The Python worker uses `ORGANIZATION_DATABASE_URL`. It loads the frozen vote cutoff and writes
  results. Juno's request path only records that analysis is needed and schedules Hatchet.
- Live queries use `conversation_analysis_publication` plus `cluster_result_*` projections. Raw
  browseable documents live in `analysis_artifact.content`, keyed by `object_key`.

## Version model

`conversation.vote_version` advances for every accepted vote once the vote sequencer numbers it,
usually within a second; unnumbered votes have a null `vote_version` and stay outside every cutoff. `conversation.analysis_input_version`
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

## Organization analysis tables

The Drizzle definitions live in
`src/lib/server/db/organization/analysis.schema.ts`.

### Scheduling and execution metadata

- `analysis_algorithm_version` records input/output contract versions, selection strategy version,
  worker image digest, configuration hash, and publication generation.
- `conversation_analysis_request` is the transactional analysis outbox and five-second coalescing
  state for a conversation.
- `analysis_job` is Juno's product-domain job identity and outcome. It does not duplicate Hatchet's
  task ledger.
- `analysis_job_attempt` records each worker attempt for a job.
- `analysis_artifact` stores browseable documents in `content` (input snapshot, flat result,
  Themis diagnostics, manifests) plus `object_key`, byte size, and SHA-256.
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

All projection primary keys include `result_id`. A new result can therefore be staged in bounded
batches while readers continue using the old active result. Only the final
`conversation_analysis_publication.active_result_id` update makes the staged rows visible.

The older `conversation_cluster_state` and `participant_cluster_assignment` tables remain temporarily
for the current participant-flow prototype. They are not the worker persistence target and should be
removed after the live-state reader is switched to `conversation_analysis_publication` and the
result-scoped projections.

## Analysis purposes

The execution foundation supports isolated purposes:

- **canonical** analysis is conversation-wide, uses the five-second coalesced request, and may advance
  `conversation_analysis_publication`; and
- **report** analysis evaluates a frozen saved-report input revision. Existing scheduling mechanisms
  request runs after input-configuration changes or on an approximately one-minute dirty-input
  window, and may advance only that report's `conversation_report_publication` pointer. These
  mechanisms do not establish the unresolved product freshness/regeneration policy; presentation-only
  name, visibility, and output-selection edits do not queue a numerical rerun.

- **exploratory** analysis evaluates an immutable administrator-requested configuration at frozen
  input/vote cutoffs, stores a transient result behind a private run attachment, and advances no
  publication pointer.

All three purposes share attempts, immutable artifacts, validation, and result-scoped projections.
Purpose-aware job identity and database publication guards preserve the boundaries: report and
exploratory results cannot enter participant-facing canonical reads, and exploratory results cannot
enter saved-report publications. The exploratory worker uses an exhaustive purpose switch and does
not send canonical live-publication notifications.

## Cohort input selection and statement weights

The shared numerical pipeline implements source-filtered cohorts without changing canonical
participant results. Source selection is evaluated before sparse-input filtering:

1. Resolve participant merge chains to canonical identities.
2. Select a canonical participant if that identity or any merged alias touched a selected source
   through conversation first-entry attribution, accepted card/vote submission provenance, or a
   participant-authored statement.
3. Load every effective vote from the selected canonical participants, including votes attributed to
   another source or no source.
4. Apply the ordinary sparse-statement and sparse-participant rules, PCA, and clustering.

This is deliberately participant inclusion rather than vote filtering. Historical source provenance
remains membership evidence after source disablement, moderation, or vote invalidation, while the
invalidated vote itself remains excluded from the clustering matrix. Merely voting on a statement
whose author used a selected source is not source-touch evidence for the voter.

A run may also provide unique finite weights greater than zero and at most `10` for multiple
statements. The default weight is `1.0`. To preserve Themis behavior, the worker fits PCA on the
ordinary imputed matrix, multiplies the selected statement columns in both fitted PCA components, and
then projects the centered matrix:

```text
components = PCA.fit(imputedVotes).components
weightedComponents[:, statement] = components[:, statement] * weight
points = (imputedVotes - columnMeans) @ weightedComponents.T
points = points * participantVoteCountScaling
```

The components are not refitted or renormalized. K-means therefore uses the weighted coordinates,
while raw vote counts, percentages, consensus, polarization, sparse filtering, and imputation remain
unweighted. Canonical runs omit source selection and weights and retain their existing behavior.

Card-answer conditions are also implemented in the shared frozen-snapshot path and intersect with
source selection before numerical processing. Conditions match selected values within a card and
require all selected card conditions across merged participant aliases. No cohort filters means the
whole eligible, authorized conversation dataset, not an empty cohort. Selecting report output cards
is separate from these input conditions and must not change the analyzed cohort or expose identities.
These paths do not settle the open product questions about nonvoters and missing answers.

The local Themis importer preserves active and historically referenced sources, statement provenance,
per-vote submission provenance, and participant first-entry attribution. Exercise the shared snapshot
and numerical path without writing jobs, artifacts, projections, or publications:

```sh
pnpm analysis:verify-local \
  --organization-id org_demdis \
  --conversation-id themis_c_83 \
  --source-id themis_source_3 \
  --statement-weight themis_s_5029=4 \
  --statement-weight themis_s_5038=2 \
  --cluster-count 4
```

The command opens a read-only Postgres transaction, freezes current conversation cutoffs, verifies
that explicit `1.0` weights reproduce baseline output, checks aggregate vote integrity, and confirms
that the canonical publication pointer is unchanged. On the current imported fixture, source 3 selects
103 participants and all 2,812 of their effective votes; 1,780 of those votes have another or no
source, proving whole-participant inclusion. Sparse filtering leaves 86 clustered participants and
2,624 votes. The example weights change PCA coordinates and, with four fixed groups, change 47 of 86
assignments after optimal label matching.

## Requesting clustering

Every domain operation that changes effective clustering input uses
`requestConversationAnalysis(...)` from `src/lib/server/conversation-analysis-request.ts`. The helper
returns a Drizzle mutation that must be included in the same PostgreSQL transaction as the domain write.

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

After a committed request that opens a new window, Juno best-effort schedules the
`conversation-analysis` Hatchet workflow when `HATCHET_CLIENT_TOKEN` is configured. Later votes keep
the same window and only advance target versions. The worker also reconciles pending eligible windows
in case the post-commit trigger is lost. The request-wide evlog event under `analysis` still records
the window, revision, target versions, eligibility time, and whether dispatch is configured.

```sh
pnpm analysis:worker
./dev-cli logs --expand
./dev-cli logs --route /o/demo/c/media-and-democracy --expand
```

This logging does not replace the durable `conversation_analysis_request` row.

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

## Insufficient data and failures

Themis first drops statements that are ≥85% missing and participants with fewer than six votes, then
requires at least three eligible participants and two statements. If that fails it raises
`NotEnoughVotesError`.

| Outcome         | `analysis_job.status` | What is stored                                                    |
| --------------- | --------------------- | ----------------------------------------------------------------- |
| Enough data     | `succeeded`           | artifacts, projections, publication pointer                       |
| Too little data | `insufficient-data`   | input snapshot, `error_code` / `error_message` on job and attempt |
| Other exception | `failed`              | input snapshot, exception text on job and attempt                 |

Failed and insufficient runs do not move `conversation_analysis_publication`. A previous ready
result stays active. The request row records `last_error_code` / `last_error_message` and either
returns to `idle` or opens the next window if a newer input version already exists.

## Artifact documents

Documents are stored on `analysis_artifact.content`. `object_key` is the stable identity, not an
object-store URL:

```text
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input.ndjson
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input-manifest.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result-manifest.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/diagnostics.json
```

`kind` values currently written:

- `input-data` — effective vote NDJSON at the cutoff
- `result-data` — flat Juno result used to stage projections
- `result-manifest` — counts and checksum of `result-data`
- `diagnostics` — raw Themis nested result

SHA-256 covers the exact stored bytes in `content`.

### `input.ndjson`

UTF-8 NDJSON contains one effective vote per line at the job's vote-version cutoff:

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

The desired wire result uses flat arrays. This maps cleanly to bounded projection batches and avoids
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

## Publication sequence

```text
Python writes analysis_artifact rows (input, result, diagnostics)
  -> create analysis_result(status = staging)
  -> insert result-scoped projection rows
  -> mark analysis_result ready
  -> advance conversation_analysis_publication.active_result_id
  -> mark the previous result superseded
```

Readers always begin at the active pointer. Partial staging and stale worker attempts are invisible.

## History and retention

History has separate layers:

- `juno_hatchet` keeps detailed operational workflow/task history according to Hatchet retention.
- Organization Postgres keeps domain job/result metadata, artifact documents, projections, and the
  active pointer.
- Projection rows are retained only while needed for active, rollback, or pinned results.

`analysis_result.retention_class` is one of `transient`, `standard`, `milestone`, or `final`.
`pinned_at`, `superseded_at`, and `delete_after` drive cleanup.

An initial policy should keep the active result, the previous result for a short rollback grace period,
and every pinned milestone/final result.

## Differences from Themis

The preserved Themis implementation used Celery/Redis and wrote directly through SQLAlchemy into
PostgreSQL tables. Juno deliberately changes the boundary:

| Themis                                            | Juno                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------ |
| Celery task and Redis debounce                    | Hatchet workflow plus organization-Postgres transactional request/outbox       |
| Worker queries current mutable votes              | Worker loads a vote-version cutoff from organization Postgres                  |
| Direct SQLAlchemy publication                     | Python writes versioned jobs, artifact documents, and projections              |
| Full result only in nested relational tables      | Complete documents on `analysis_artifact` plus compact projections             |
| Current result inferred with `valid_till IS NULL` | Explicit atomic `conversation_analysis_publication` pointer                    |
| Old child rows deleted when replacing results     | Result-scoped rows permit rollback/history; retention cleans them deliberately |
| No durable failure/job model                      | Hatchet execution state plus product-domain job/result metadata                |
| Cluster name used as identity                     | Result-local `clusterId` is identity; label is display text                    |
| Nested centers contain participants/statements    | Flat wire arrays support validation and bounded projection writes              |
| Coefficients only                                 | Coefficients plus deterministic selection scores/ranks for fast voting queries |

When porting, preserve the numerical filtering, matrix imputation, PCA, K-means, cluster statistics,
and conversation metrics first. Add ranking as a separately versioned selection strategy and
regression-test the numerical fields against representative Themis fixtures before changing behavior.
