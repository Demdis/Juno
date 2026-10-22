# Ticket 09: bounded creation slice (source-only research)

## 1. Gap and earliest real interaction

Candidate `b865449` has exploratory-result rendering and legacy report creation, but not named save-from-analysis. Ticket 09 supersedes the older no-name/inline-create product document: compact named entries, stable links, lightweight editing, multiple reports; history remains unconfirmed. This slice proves creation/persistence only, not full 09 acceptance.

Earliest honest entry: `/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]`, with a seeded, retained successful run and actual rendered result. Extract the Save dialog mount into the candidate's existing ready-run page; do not import Root's entire workspace. Selectors: Save trigger within the ready result, dialog, `#save-report-name`, `#save-report-visibility`, dialog submit; then `/reports` list item containing the entered name and its open link. Root's dialog IDs are already explicit; scope the trigger separately from the submit.

## 2. Owning source bundle

Paths relative to `src/`:

- `lib/server/repositories/conversation-reports.ts`: name/output fields in DTO/select/write; extract `persistNewReport` and `createReportFromExploratoryRun`; preserve existing creation/event behavior. This method checks tenant/conversation, expiry, succeeded status, schema version and frozen configuration hash; copies configuration, never attaches the exploratory result.
- `lib/server/conversation-report-presentation.ts`: name normalization plus existing output-ID validation if retaining Root's dialog contract.
- `routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/reports.remote.ts`: `saveAnalysisAsReport`, trusted slug resolution, strict validation and error mapping; `getReportOutputOptions` only if retaining optional-output controls.
- `lib/components/report-configuration/save-analysis-report-dialog.svelte`: dialog and successful-save status/link.
- Same admin prefix, `report/runs/[runId]/+page.svelte`: import/mount dialog only when editor and successful rendered result; retain candidate loader/poller.
- Same prefix, `reports/+page.server.ts` and `+page.svelte`: serialize/display name and compact entries; avoid importing editing/output-management wholesale for creation-only proof.

Use existing request-bound `createRequestOrganizationsContext`; repository independently enforces report edit, listing/run reads enforce report read. No new route-level queries. Root's presentation-edit transaction/event is a later coherent 09 extension, not required for initial creation.

## 3. Minimum completed setup and assertions

Normal local fixture boundary is organization Postgres, not R2 or intercepted responses. Existing conversation fixtures lack completed results. Add setup later in the isolated fixture lifecycle, not through Run or vote-seed scripts.

Required graph: control organization/auth membership; matching organization conversation, participants, published statements, votes and answered cards; algorithm version; unexpired succeeded exploratory run with normalized nonempty configuration/hash and valid cutoffs; exploratory-purpose historical job and succeeded attempt; result-data/result-manifest artifact rows scoped to that job/attempt; ready analysis result with validation/projection timestamps; run-result attachment. Historical job rows are setup, never dispatched work.

Artifacts require unique object keys, schema/media metadata, byte sizes and SHA-256; local documents live in `analysis_artifact.content`. Rendering reads projections, not these documents; exact worker-output document schema was not established in this research and must not be fabricated as execution evidence.

Seed matching cluster, participant-coordinate, statement-metric and cluster-statement projections: finite coordinates, consistent counts, positive unique ranks, bounded shares, matching expected projection counts. Every participant answers/votes, avoiding missing-answer policy. No card-output aggregates are needed with output selection empty; selected output would require frozen schema-version-1 card aggregates.

Assert save creates one report/revision/creation event, exact copied configuration/hash, name and stable locator; reload and fresh authenticated browser retain the named row/link. Nonempty configuration creates a pending report request, not a ready saved-report result. Verify no report publication/canonical-pointer advance. Unauthorized save must reject with no durable change; anonymous private-link viewing returns 404. Do not claim anonymous access proves a private report reload.

## 4. Dependencies and barriers

Unavoidable 07 dependency: saving a trusted successful run. Existing candidate rendering covers this; 08 workspace/history and 12 drilldowns can wait. Keep 10 output empty; importing its full machinery is unnecessary. Defer 11 population/missing-answer policy and 21 rolling/frozen decisions entirely.

Start only after independent isolation review and owned disposable PostgreSQL lifecycle/schema readiness. Reused 0022 source is not application proof. No services, SQL, tests, browser, infrastructure review or implementation executed here; shared runtime/auth/source and concurrent work remain untouched.


## Completed-analysis fixture contract

### Scope and version boundary
Static research only against Candidate `b865449` (`finish/ticket-01-access-guard`). Candidate and Root matched for `services/analysis-worker/src/analysis_worker/contracts.py`, `flatten.py`, and `src/lib/server/repositories/analysis-results.ts`; `persist.py` differs. The producer contract below is Candidate-only, not a product-defect verdict. No reusable complete validated setup fixture was established: a **new typed setup builder** is needed. Seeded completion is SETUP, never worker-execution evidence. No operations or tests were run for this section.

### 1. Actual reader and readiness contract
The Candidate route `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]/+page.server.ts:27–47` calls `exploratoryAnalyses.getRun`, then, when `run.resultId` exists, `loadUnpersonalizedPublicReportForResult`. The repository `src/lib/server/repositories/conversation-exploratory-analyses.ts:90–131,161–165` scopes the run and attachment by organization, conversation and run; `getRun` authorizes `report:read`. The wrapper is `src/lib/server/conversation-live.ts:87`; the rendering repository method is `createAnalysisResultRepository(...).getPublishedPublicReport` in `src/lib/server/repositories/analysis-results.ts:437–501`.

For an explicitly resolved result, that reader requires matching `organizationId`, `conversationId`, `id`, and `analysisResults.status = ready` (:456–475). It then reads scoped projection rows (:520–603), including statement rows joined to currently `published` statements (:553–563). **This is not a full artifact-document validator:** the inspected Node reader does not parse `analysisArtifacts.content`, recompute artifact hashes, compare expected projection counts, or independently establish successful job/attempt lineage. Do not attribute such validation to it.

The database contract supplies `analysis_result_ready_shape_check` in `src/lib/server/db/organization/analysis.schema.ts:849–851`: `ready` requires non-null `validatedAt` and `projectionVerifiedAt`. There are no separate `validationStatus` or `projectionStatus` fields here; result statuses are `staging/ready/rejected` (:722,825). Artifact attempt shape is enforced at :704–708; tenant/job and attempt foreign keys are at :676–688 and :791–823. The artifact references on a result are tenant/job-scoped; the builder must additionally assert that both referenced result artifacts have that result's exact `attemptId` and correct `kind`. Reader permissiveness is not permission to use empty documents.

### 2. Candidate producer serialization and typed documents
Use `ClusteringResult` and its nested types in `services/analysis-worker/src/analysis_worker/contracts.py`, then the semantics of `flatten_clustering_result` in `flatten.py`; do not fabricate empty artifact documents. The flattened document owns `summary`, `clusters`, `participants`, `statements`, and `clusterStatements`. Preserve finite coordinates, valid cluster membership, integral vote aggregates, and the producer's ranks/selection fields.

Candidate `services/analysis-worker/src/analysis_worker/persist.py:_publish_result:1063,1112–1174` adds `schemaVersion`, `jobId`, `attemptId`, `organizationId`, `conversationId`, `analysisInputVersion`, `sourceVoteVersion`, `algorithmVersion`, `selectionStrategyVersion`, `generatedAt`, and noncanonical `purpose`. Its actual result serialization (:1130) uses Python JSON with **tab indentation plus one trailing newline**, default insertion order (`sort_keys=False`), default `ensure_ascii=True`, and default indented separators (comma without trailing space; colon followed by a space). It is not sorted-key compact JSON. `_sha256:112–113` hashes the body's default UTF-8 encoding with SHA-256 and returns a hexadecimal digest. Hash and byte size must describe those exact serialized bytes, including the final newline, not a later reserialization.

Manifest serialization (:1152–1174) uses the same indentation/newline convention. Its fields are `schemaVersion/jobId/attemptId/analysisInputVersion/sourceVoteVersion/algorithmVersion/resultObjectKey/generatedAt/byteSize/sha256/counts`; `counts` keys are exactly `clusters/participants/statements/clusterStatements`. `byteSize` and `sha256` describe result-data bytes. Both artifacts use attempt-scoped object keys (:1137,1183), with `result-data` and `result-manifest` kinds (:1139–1187). The call site passes result-data `row_count` as participant projection length and manifest `row_count` as one. The body of the called `_insert_artifact` helper was not established in this Candidate module; do not claim its internal metadata derivation was verified. Future builder must explicitly validate artifact metadata/content consistency without invoking persistence or worker operations.

### 3. Projection, attachment and cutoff invariants
Producer insertion mappings are `persist.py:1203–1338`; schema identifiers are `analysisResults` and the four `clusterResult*` tables in `analysis.schema.ts`.
- `counts.clusters` equals cluster rows, `clusterCount`, and `expectedClusterProjectionCount`.
- `counts.participants` equals participant-coordinate rows and `expectedParticipantProjectionCount`; retain the typed summary distinction between `participantCount` and `participantsClustered`.
- `counts.statements` equals metric rows and `expectedStatementProjectionCount`.
- `counts.clusterStatements` equals cluster-statement aggregate rows and `expectedClusterStatementProjectionCount`.

Each row shares the trusted organization/conversation/result scope; cluster references, statement references and participant references must resolve, and composite keys must be unique. Aggregate counts, percentages, coefficients and selection ranks come from the same typed model/flattening recipe as artifact content, not an unrelated projection fixture. Use synthetic participants who all vote and answer the relevant cards. Keep `outputCardIds` empty, with no aggregate card outputs; do not select ticket 11 denominator behavior or change ticket 21 source policy.

Run `targetInputVersion/targetVoteVersion`, job `analysisInputVersion/sourceVoteVersion`, result equivalents, and document/manifest cutoffs must agree. Candidate `_prepare_exploratory_clustering_input:751–772` passes these as `analysis_input_version_cutoff/vote_version_cutoff`; this is version cutoff evidence, not a newly discovered reader timestamp filter. Place all fixture evidence within the frozen snapshot; keep `lastVoteAt` consistent with the typed summary and preceding generation. Producer `generatedAt/validatedAt` are established together (:1114,1245–1247); `projectionVerifiedAt`, attachment `attachedAt`, and successful run `completedAt` use the later publication timestamp (:1342–1345,1372–1394). Use coherent ordering and an unexpired `expiresAt/deleteAfter`; these are fixture consistency guards, not extra claims about Node-reader enforcement.

Seed a historical exploratory job and succeeded attempt; assert exact job/attempt linkage across result, artifacts and run. Attach only that result through `conversationExploratoryAnalysisRunResults` with matching organization/conversation/run (:1372–1381). Run is retained `succeeded`, with nonempty canonical normalized configuration, its configuration schema version and matching configuration hash; job purpose is exploratory. No canonical/report publication pointer should be installed for this exploratory setup.

### 4. Earliest robust seed guard and acceptance boundary
Immediately after the independently owned resource/database identity guard succeeds, **before the first insert**, validate the entire in-memory seed graph: Candidate-version contract, normalized nonempty frozen configuration/hash, synthetic typed result, canonical serialized bytes and hashes, metadata/lineage, all count equalities, scoped references, cutoff versions, timestamps and retention. Fail closed on any mismatch. This setup-specific validation is needed because the actual rendering reader is narrower than a full worker-document verifier.

Only a future implementation may insert the validated graph in an owned-resource transaction. Read back the persisted artifacts, exact metadata, attachment and scoped projection counts, compare against the validated model, and then exercise the authorized ready-run read path before browser acceptance. Do not import/run app factories, serializer modules, jobs, queues or workers as part of this research; a small pure Candidate-compatible serializer/builder is an implementation requirement, not completed evidence.

The subsequent REAL browser named-report save/reload must copy the frozen configuration and queue the report's **own** analysis. First acceptance is persisted named report plus pending state, not ready report-worker output. No setup-only success may be reported as worker execution. Existing privacy/historical HTTP concerns remain open; Root runtime/auth/source/index and the actor-unknown Root 16 index drift remain untouched. This section neither reviews the concurrent isolation work nor claims full-ticket completion.


### Artifact-insert helper follow-up

A later static inspection of the current Candidate completes the earlier helper-body gap. `services/analysis-worker/src/analysis_worker/persist.py:1670–1715` defines `_insert_artifact`; it takes the serialized document as a string `body` and inserts the `analysis_artifact` identity, organization/conversation/job/attempt lineage, kind, object key, schema version, media type, content, byte size, hash, row count and creation/verification timestamps. It stores the supplied string directly, without a JSONB adapter or JSONB cast. Byte length uses the string’s encoded bytes; `_sha256` at line 112 uses default UTF-8 encoding, SHA-256 and a hexadecimal digest. This is consistent with preserving the producer’s exact pretty-printed document and final newline rather than reconstructing a JSONB value.

The insert uses object-key conflict DO NOTHING, not an update. The future fixture must therefore use unique run/job/attempt-scoped object keys and validate readback identity, content, byte length and digest rather than assuming a conflict replaced content. This is static fixture-contract information only: no serializer, worker, SQL, fixture or application execution occurred in this follow-up.
