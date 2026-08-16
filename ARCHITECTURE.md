# Juno Platform Architecture

**Status:** Draft
**Last updated:** 2026-08-15
**Scope:** Initial architecture for the Themis 3.0 reimplementation

## 1. Purpose

Juno is a multitenant participant voting and deliberation platform. Organizations create conversations, distribute them publicly or privately, collect participant votes and metadata, and publish reports describing agreement, disagreement, and participant clusters.

This document defines the proposed hybrid architecture: Cloudflare hosts the web and product-data plane, while a self-hosted Hatchet control plane and Python workers run durable background processing. It covers:

- the SvelteKit web application and API;
- multitenant organization and access boundaries;
- relational, object, and cached data;
- asynchronous vote processing and clustering;
- reliability, recovery, security, and observability.

It is a planning document, not a final implementation specification. Decisions marked **Validate** must be confirmed through a prototype or load test.

## 2. Goals

- Run the web application and primary product-data infrastructure on Cloudflare while deploying background processing independently.
- Keep organization data isolated by an explicit tenant boundary.
- Support anonymous, optionally authenticated, and authentication-required participation.
- Support public listed, public unlisted, and private conversations.
- Allow private access through explicit people, verified email domains, organization membership, or imported participant datasets.
- Keep vote submission fast while clustering runs asynchronously.
- Make clustering repeatable, versioned, retriable, and observable.
- Support Python, Rust, or other native clustering implementations without forcing them into the Workers runtime.
- Make public conversations and reports globally cacheable.
- Preserve a migration path if D1 or a specific Cloudflare product no longer fits the workload.

## 3. Non-goals

- Selecting the final clustering algorithm.
- Defining the visual design or complete route inventory.
- Building a general-purpose data warehouse in the first release.
- Guaranteeing that all third-party integrations run on Cloudflare. Social OAuth and outbound transactional email may require external providers.
- Prematurely optimizing for millions of simultaneous participants before realistic load testing.

## 4. Architecture principles

1. **Every resource has a tenant.** Conversations, statements, participant records, votes, datasets, sources, reports, and analysis jobs belong to one organization.
2. **The control plane is separate from tenant data.** Platform identity and tenant routing must not depend on scanning tenant databases.
3. **Product and orchestration state have explicit owners.** D1 is authoritative for product data and publication state; Hatchet's PostgreSQL is authoritative for workflow execution state. Caches are disposable projections, and immutable artifacts are reproducible records tied to versioned source data.
4. **Public and private delivery are separate paths.** Private content never becomes public merely because an object URL or cache key is known.
5. **Heavy computation is asynchronous.** Request Workers persist votes and analysis requests; Hatchet dispatches work to independently deployed Python workers.
6. **All asynchronous operations are idempotent.** Hatchet provides at-least-once execution, so every task and publication operation must tolerate retries.
7. **Analysis is versioned.** Results identify the exact analysis-input and algorithm versions that produced them.
8. **Start simple behind stable boundaries.** Storage adapters and job contracts must allow later repartitioning without rewriting product logic.

## 5. System context

```text
Participant/Admin
  │ HTTPS
  ▼
SvelteKit on Cloudflare Workers ───────▶ D1 / R2 / CDN
  │                                      product data and artifacts
  │ HTTPS trigger/schedule
  ▼
Hatchet Lite API + engine ◀────────────▶ dedicated Hatchet PostgreSQL
  │ gRPC/TLS task dispatch                 orchestration state
  ▼
Python Hatchet workers
  │ HTTPS claim/publish + short-lived, exact-key R2 access
  └────────────────────────────────────▶ Juno internal analysis API
                                           │
                                           └──────────────▶ D1 / R2
```

Hatchet never connects to D1. Python workers never receive D1 credentials. The internet-reachable boundaries are the Hatchet API/worker endpoint and Juno's internal analysis API; both require explicit service authentication and TLS.

## 6. Platform services

| Concern                 | Service                         | Responsibility                                                                                       |
| ----------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Web application         | Workers + Static Assets         | SvelteKit UI, SSR, API, authentication and authorization                                             |
| Product relational data | D1                              | Organizations, conversations, statements, votes, access rules, result metadata and publication state |
| Blob storage            | R2                              | Imports, attachments, immutable clustering snapshots/results, exports and generated reports          |
| HTTP caching            | Cache API/CDN                   | Public directory, public conversation pages and public reports                                       |
| Durable orchestration   | Self-hosted Hatchet Lite        | Workflow scheduling, task dispatch, concurrency, retries, timeouts and operational dashboard         |
| Orchestration state     | Dedicated PostgreSQL            | Hatchet-owned workflow and task execution state                                                      |
| Heavy compute           | Python Hatchet workers          | Versioned clustering and report processing outside the request runtime                               |
| Background deployment   | Docker-capable compute platform | Runs Hatchet Lite, PostgreSQL and independently scalable Python workers                              |
| Secrets                 | Platform secret stores          | Separate web, Hatchet and worker credentials; no secrets in workflow payloads                        |
| Observability           | Workers telemetry + Hatchet UI  | Request telemetry plus workflow, task and worker execution telemetry                                 |

**Decision:** begin with Hatchet Lite backed by dedicated PostgreSQL. Hatchet Lite is appropriate for the initial low-volume deployment. Moving to Hatchet's multi-service Docker Compose or Kubernetes deployment is an operational scaling change, not an application contract change.

## 7. Repository layout

The proposed target layout is:

```text
apps/
  web/                       SvelteKit application and internal analysis API
services/
  analysis-worker/           Python package, Hatchet workflows/tasks and Dockerfile
  hatchet/                   self-hosting configuration and deployment runbook
packages/
  contracts/                 versioned input, output and publication schemas
  data/                      repositories, migrations and tenant routing
  auth/                      identity and authorization policies
  observability/             structured logging and tracing helpers
docs/
  decisions/                 architecture decision records
```

The current repository may reach this layout incrementally; directory movement is not required before the worker boundary is implemented. Use `@sveltejs/adapter-cloudflare` with Workers Static Assets. The deprecated `adapter-cloudflare-workers` package must not be used.

Hatchet and Python workers deploy separately from the SvelteKit-generated Worker. Web, orchestration and algorithm releases remain independently deployable, with explicit versioned contracts between them.

## 8. Multitenancy

### 8.1 Tenant identity

`organization_id` is the tenant identifier. It is immutable and must be present in:

- authenticated organization context;
- every tenant-owned database record;
- Hatchet workflow and task payloads;
- R2 object prefixes;
- cache keys;
- logs and audit events.

A user may belong to multiple organizations. The active organization is selected explicitly and is never inferred only from a URL parameter supplied by the client.

### 8.2 Administrative roles

Platform and organization roles are separate:

- **Platform administrator:** manages organizations, platform configuration, incidents and audited cross-tenant support.
- **Organization owner/admin:** manages only one organization's members, conversations, datasets, distribution and reports.
- **Organization analyst/editor:** receives narrower organization-scoped permissions.
- **Participant:** has no organization administration permissions.

Cross-tenant support actions must require an explicit platform-admin capability and create an audit event.

### 8.3 Data isolation

The logical database architecture is:

```text
Control-plane D1
  global users and identities
  organizations
  organization memberships and roles
  organization login domains
  platform administrators
  platform audit log
  aggregate platform metrics

Organization-data D1
  conversations and settings
  access rules and explicit allow-lists
  statements and sources
  participants and metadata answers
  votes
  datasets and distribution links
  reports
  analysis job and result metadata
```

All tenant tables include `organization_id`, even when the physical database contains only one tenant. This provides defense in depth and preserves future repartitioning options.

### 8.4 Initial D1 partition decision

**Decision:** begin with two EU-located databases:

- one control-plane D1 database for global identity, organizations, memberships, platform administration and aggregate platform status;
- one organization-data D1 database for tenant-owned product data, with `organization_id` on every table and index that requires tenant scoping.

This is deliberately simpler than read replicas, fixed shards, or one database per organization. The repository boundary still separates control-plane and organization data so a large organization can move to a dedicated D1 database later if measured storage or write throughput requires it.

No product request may join control-plane and organization data implicitly. The application resolves trusted organization context first, then executes explicitly tenant-scoped organization-data queries.

## 9. Conversation access model

A conversation has one discovery/access mode:

| Mode            | Listed publicly | Link sufficient | Sign-in required |
| --------------- | --------------- | --------------- | ---------------- |
| Public listed   | Yes             | Yes             | Configurable     |
| Public unlisted | No              | Yes             | Configurable     |
| Private         | No              | No              | Yes              |

Private access is granted when the authenticated identity matches at least one enabled rule:

- explicitly allowed verified email;
- verified email under an allowed domain;
- membership in the owning organization;
- identity linked to an allowed imported participant record.

Authorization checks use current D1 data and are not served from a separate application cache.

Anonymous participant sessions use opaque signed identifiers. If an anonymous participant later signs in, the server performs an explicit, audited merge that preserves vote uniqueness.

## 10. Relational data

### 10.1 Core entities

The initial logical model includes:

- `users`
- `identities`
- `organizations`
- `organization_memberships`
- `conversations`
- `conversation_languages`
- `conversation_access_rules`
- `conversation_allowed_people`
- `conversation_allowed_domains`
- `participants`
- `participant_external_ids`
- `statements`
- `statement_translations`
- `votes`
- `metadata_questions`
- `metadata_answers`
- `participant_datasets`
- `distribution_sources`
- `reports`
- `analysis_jobs`
- `analysis_results`
- `audit_events`

### 10.2 Vote invariants

- A participant has at most one current vote per statement.
- Stored semantic values are `agree`, `disagree`, and `skip`; custom labels are presentation only.
- Every accepted vote records a monotonic conversation vote version.
- Every mutation that changes effective analysis input—including vote acceptance/invalidation and participant merge resolution—advances a monotonic conversation analysis-input version.
- Anti-bot-rejected votes are recorded as security events but not counted as accepted votes.
- Participant and external dataset identifiers are never exposed in public report data.

### 10.3 D1 consistency

Do not enable D1 read replication initially. Juno is primarily an EU-local application, and the additional replica/session complexity is not justified yet.

Keep queries tenant-scoped, indexed, and short because each D1 database executes them serially. Use normal D1 transactions/batches for vote writes, version increments, authorization changes and job claiming. Reconsider replication only if measured user latency requires it.

### 10.4 Analysis domain state

Hatchet's task history does not replace product-domain state. Organization D1 stores:

- one `analysis_request`/outbox row per conversation, including window ID, request revision, target input version, desired algorithm version, eligibility/dispatch state and latest completion;
- one immutable domain `analysis_job` per conversation/input/algorithm identity, including Hatchet run ID, lease/fencing data, artifact manifests, outcome and product-safe error summary;
- immutable `analysis_result` metadata and result-scoped compact projections; and
- one conversation publication row pointing to the active result.

Hatchet attempt details, task dependencies, retry schedules and worker heartbeats remain in Hatchet PostgreSQL and are not copied wholesale into D1. The concrete tables, indexed read paths, R2 wire formats, retention model, and Themis porting differences are defined in [Analysis and clustering persistence](./docs/analysis-clustering.md).

All clustering-relevant mutations advance `conversation.analysis_input_version`. Records needed to reproduce effective input—including invalidations and participant identity resolution—record the version at which they took effect. Snapshot export reads against a fixed input-version cutoff. If export requires pagination, each query uses that cutoff and immutable/versioned rows rather than current mutable state. The input manifest records organization, conversation, input and source-vote versions, schema and algorithm contract versions, row counts, generation time and content checksum.

## 11. R2 object layout

Use shared environment-specific buckets with tenant-prefixed immutable keys:

```text
imports/{organizationId}/{datasetId}/{version}/original.xlsx
imports/{organizationId}/{datasetId}/{version}/normalized.ndjson
attachments/{organizationId}/{conversationId}/{assetId}/{version}
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input.ndjson
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/input-manifest.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result.json
analysis/{organizationId}/{conversationId}/{inputVersion}/{algorithmVersion}/attempts/{attemptId}/result-manifest.json
reports/{organizationId}/{reportId}/{version}/report.pdf
exports/{organizationId}/{exportId}/{version}/participants.csv
backups/d1/{databaseId}/{timestamp}.sql
```

R2 Worker/S3 access is strongly consistent. Public CDN caching can serve stale overwritten objects, so published artifacts use immutable versioned keys. Attempt outputs and manifests are never overwritten. Each attempt manifest records its schema version, byte size and checksum; retries may reuse an existing object only after its checksum and metadata match. D1 publication selects one immutable attempt manifest as the active result.

Private objects are read through an authenticated Worker. Do not expose a public R2 URL for private imports, reports, participant exports, or analysis snapshots. For analysis, Juno derives object keys from the claimed job and issues short-lived signed access only for those exact keys; Hatchet payloads and worker input cannot choose arbitrary tenant prefixes.

## 12. Caching

### 12.1 Cache API/CDN

Cache complete public HTTP responses for:

- the public conversation directory;
- public conversation introductions;
- public organization profiles;
- published reports and highlights;
- immutable public assets.

Cache keys include language and published content version. Personalized, private, draft, and authorization responses are not shared-cacheable.

Prefer immutable versioned URLs. Where mutable URLs are required, use short TTLs and explicit purge after publication.

### 12.2 Application cache

Do not provision Workers KV initially. D1 owns application data and Cloudflare's Cache API/CDN handles public HTTP caching.

If measurements later identify a cache that the CDN cannot serve effectively, evaluate a serverless Redis provider for that specific access pattern. Redis is not part of the initial architecture and must not become an additional source of truth.

### 12.3 Cache invalidation

Publication follows this order:

1. write and validate the immutable R2 result manifest;
2. stage and verify result-scoped D1 projections;
3. atomically commit the active version pointer in D1;
4. invalidate or advance public cache keys; and
5. emit a publication audit event.

If invalidation fails, retry it asynchronously. Correctness comes from versioned keys, not perfect purge delivery.

## 13. Vote submission flow

```text
Participant
  → SvelteKit vote endpoint
  → resolve conversation and tenant
  → authenticate or validate anonymous session
  → check private access when applicable
  → anti-bot and idempotency checks
  → transactional vote upsert, version increments and analysis-request/outbox upsert in D1
  → when this vote opens a window, best-effort schedule one Hatchet workflow for its eligible time
  → return accepted vote and progress without waiting for clustering
```

D1 stores votes and the domain-level record that analysis is needed. The analysis-request/outbox upsert occurs in the same D1 batch as the accepted vote, so a failed call to Hatchet cannot lose the need for processing. The first vote in an idle period creates a stable window ID and eligibility time. The post-commit call schedules that window in Hatchet with the window ID as its idempotency key; later votes only advance the target input version in D1. A scheduled reconciler repairs pending windows that were not successfully registered with Hatchet.

Workflow inputs contain identifiers and versions, never the vote dataset. The Python worker obtains snapshots and publishes results through an authenticated internal analysis API owned by Juno. This keeps D1 access, tenant checks and publication rules in the TypeScript data layer rather than giving the worker unrestricted database credentials.

The database unique constraint remains the final protection against duplicate votes. Initial anti-bot checks can use D1 timestamps; move short-lived participant rate state elsewhere only if measurements show that it is necessary.

## 14. Clustering pipeline

### 14.1 Trigger and coalescing policy

Analysis may be requested by:

- an active conversation receiving accepted votes;
- an organization administrator;
- conversation closure;
- an algorithm-version migration;
- scheduled reconciliation.

D1 stores one conversation-level analysis request/outbox record with the current window ID, target analysis-input version, source vote version, desired algorithm version, eligibility time, dispatch state and request revision. The first accepted vote after an idle period opens a fixed five-second window. Further mutations advance the target versions without moving the window or scheduling another run.

Hatchet receives one small scheduled workflow reference per window:

```json
{
	"organizationId": "org_123",
	"conversationId": "conv_456",
	"windowId": "...",
	"requestRevision": 27,
	"reason": "vote-window"
}
```

The workflow does not trust a version captured in the trigger. At execution it claims the latest eligible revision for that window through Juno's internal API. Hatchet uses the window ID as trigger idempotency key and applies a per-conversation concurrency key with `CANCEL_NEWEST`; D1 claiming is still the final duplicate/stale protection.

A claim creates or returns a domain job with an attempt ID, fencing token and renewable lease. Every state-changing callback must present that token. The worker renews the lease with compare-and-set heartbeats during long tasks. After expiry, cancellation or supersession, the token cannot be renewed or used to stage/publish; a Hatchet retry must claim a new attempt and fencing token. Duplicate triggers and at-least-once task execution are expected, so claiming, artifact writes and publication are idempotent.

If newer input arrives while a workflow is active, D1 records it without stacking a workflow. Successful or terminal completion closes the claimed window. If the target input version is still newer than the completed version, that completion transaction creates the next fixed window. Juno's completion handler then best-effort schedules it using the web service's Hatchet credential; the Python worker never receives that trigger credential, and reconciliation remains the fallback.

### 14.2 Hatchet workflow

Use a deterministic application job identity derived from:

```text
organizationId + conversationId + analysisInputVersion + algorithmVersion
```

The Hatchet workflow runs on the Python worker and performs:

1. **Claim:** call Juno's internal API to claim or retrieve the idempotent domain job and fencing token.
2. **Snapshot:** ask Juno to export the exact effective analysis-input version and immutable manifest to R2.
3. **Compute:** read the snapshot and execute the versioned clustering algorithm in Python.
4. **Store:** write the complete result to an immutable attempt key and submit its checksum.
5. **Validate:** have Juno independently verify the manifest, tenant/job association, schema and algorithm versions, checksums, cardinality limits, referenced IDs and privacy thresholds.
6. **Stage:** write compact D1 report and participant projections under the candidate result ID in bounded idempotent batches, then verify expected counts.
7. **Activate:** atomically advance the active-result pointer using the fencing token and publication-generation policy.
8. **Invalidate and complete:** refresh caches and record timing, resource and outcome metadata.

Hatchet owns workflow scheduling, task dependencies, retries, timeouts and execution history in its dedicated PostgreSQL database. D1 does not duplicate Hatchet's complete task ledger; it stores only domain job identity, input/output references, publication state and product-visible failure information.

Each step may execute more than once. Attempt-specific R2 keys prevent retry overwrites, internal API commands use idempotency keys and fencing tokens, and D1 activation uses compare-and-set publication checks. Projection staging may span multiple D1 batches; only the final pointer change makes the fully verified result visible.

### 14.3 Python worker contract

The worker receives a versioned workflow input containing references rather than raw votes:

```json
{
	"jobId": "...",
	"organizationId": "...",
	"conversationId": "...",
	"analysisInputVersion": 1849,
	"sourceVoteVersion": 1842,
	"algorithmVersion": "2026-08-a",
	"inputObjectKey": "analysis/.../input.ndjson",
	"outputObjectKey": "analysis/.../attempts/{attemptId}/result.json"
}
```

The Python worker:

- runs as a long-lived Hatchet worker in a reproducible container image;
- connects outbound to the Hatchet engine and receives tasks over Hatchet's worker protocol;
- signs Juno API requests with a dedicated rotatable worker credential and receives short-lived signed access for exact R2 object keys;
- runs the versioned NumPy/pandas/scikit-learn clustering implementation;
- emits progress and structured logs correlated by job ID;
- never receives general D1 credentials; and
- cannot make a result public except through Juno's version-checked publication endpoint.

The full clustering result follows a language-independent versioned contract. The reference Python records under `reference/themis-clustering/` are a behavioral starting point, not the deployed service boundary until the contract is finalized and tested.

### 14.4 Stale computations and publication

New analysis input may arrive while a job runs. A completed result remains reproducible for its recorded input version, but it must never overwrite a newer published result.

Publication uses staged writes followed by one tenant-scoped activation operation that:

- verifies the current fencing token, job, conversation, desired algorithm generation and artifact metadata;
- rejects a result superseded by a newer already-active input version or by a newer algorithm publication generation;
- verifies that all expected compact projections exist under the candidate result ID;
- atomically advances the active-result pointer; and
- records the input version, source vote version, algorithm version and generation time.

Participant-facing queries select projections through the active-result identifier, so partially written projections from an unpublished job are never visible. This requires result-scoping the current `participant_cluster_assignment` model instead of overwriting one row per participant globally. After completion, pending analysis-request state remains dirty when a newer input version exists, allowing the dispatcher to schedule the next run.

## 15. Scheduled and reconciliation work

Use Hatchet scheduled workflows for background maintenance that does not require request-runtime bindings. Use a small authenticated Juno endpoint or Cloudflare Cron trigger where scanning D1 is required. Scheduled work includes:

- dispatching pending analysis windows whose post-commit Hatchet scheduling call failed;
- finding dirty conversations with no active workflow;
- retrying failed cache invalidation;
- refreshing active public reports;
- expiring private invitations and participant links;
- retention and cleanup policies; and
- reconciling domain jobs with Hatchet runs stuck beyond their expected duration.

Schedules are recovery and reconciliation mechanisms, not the sole record that work exists. Hatchet PostgreSQL owns workflow execution state; D1 owns pending analysis intent and product publication state. Hatchet terminal-state webhooks update D1 when possible, while reconciliation queries Hatchet to repair missed callbacks or workflows whose worker died before reporting failure.

Infrastructure backups are separate from application reconciliation. A privileged operational job uses the supported Cloudflare export API/CLI to create D1 exports and transfer them to R2; its credentials, consistency behavior and alerts are documented in the backup runbook rather than embedded in an application worker.

## 16. Authentication and authorization

### 16.1 Identity

Support:

- anonymous participant sessions;
- email-based login;
- configured social/OIDC providers;
- organization member accounts;
- platform administrator accounts with stronger controls.

Sessions should use secure, HTTP-only cookies with server-side revocation state or short-lived signed claims. Provider tokens and secrets use Workers Secrets and are not stored in plaintext.

### 16.2 Authorization order

Every protected request performs:

1. authenticate identity/session;
2. resolve active organization from trusted membership and routing data;
3. load the resource and verify its `organization_id`;
4. enforce role or conversation access policy;
5. record sensitive platform-admin operations.

Never authorize solely from client-provided `organization_id`, R2 key prefixes, or CDN-cached responses.

### 16.3 Domain access

An `@domain` rule applies only to a verified email identity from the configured authentication provider. A user typing an email address is not sufficient proof of domain ownership.

### 16.4 Background service authentication

Use separate principals for the web application's Hatchet trigger client, Python workers, reconciliation, and operators. The web stores a least-privilege Hatchet API token in Workers Secrets. A worker stores a separate rotatable secret and signs each internal-API request over method, path, timestamp, nonce and body hash; Juno enforces a short replay window, supports overlapping keys during rotation and records the authenticated service principal. TLS is mandatory.

The internal API derives organization, conversation, input version and R2 keys from the server-side claimed job. It never authorizes from worker-supplied tenant IDs or object keys alone. Fencing tokens are capabilities for one claimed job, not general credentials, and are invalidated by lease expiry, cancellation or supersession.

Hatchet's dashboard requires non-default operator authentication. Bootstrap registration/default credentials are disabled after initialization. Hatchet API, engine and PostgreSQL are private-networked where the deployment platform permits; any externally reachable Hatchet HTTP or gRPC endpoint requires TLS, firewall restrictions and rotated credentials.

## 17. Privacy and data protection

- Separate public analysis IDs from external participant IDs and login identities.
- Keep raw participant imports and matching tables private.
- Give clustering jobs only the minimum fields required by the algorithm.
- Apply minimum group-size suppression before publication.
- Moderate plain-text comments before public report inclusion.
- Define tenant-level retention for raw votes, identifiers, imports, comments and generated exports.
- Audit exports, platform support access, role changes and private-access changes.
- Support organization export and deletion without scanning unrelated tenants.

Regional placement and legal requirements for participant data remain an explicit deployment decision.

## 18. Reliability and recovery

### 18.1 Idempotency

- Vote mutations use participant/statement uniqueness and request idempotency keys.
- D1 analysis requests coalesce repeated signals while preserving the latest requested analysis-input version.
- Hatchet workflow triggers and tasks tolerate duplicate delivery and at-least-once execution.
- Application jobs use deterministic identities across retries.
- R2 inputs and outputs use immutable deterministic keys.
- Publishing uses an idempotent input-version, algorithm-generation and fencing-token check.

D1 and Hatchet PostgreSQL cannot share a transaction. The D1 outbox, idempotent Hatchet trigger key, claimed-job fencing token, Hatchet terminal-state webhook and periodic reconciliation together close the dual-write gaps. Losing a trigger or callback delays analysis but cannot lose a committed request or allow an obsolete worker to publish.

### 18.2 Retries and terminal failures

- Configure bounded exponential backoff, timeouts and cancellation behavior in Hatchet.
- Record terminal product-visible failures in D1 for reconciliation and manual retry; detailed task attempts remain in Hatchet.
- Preserve failed analysis artifacts and structured logs for diagnosis according to retention policy.
- Expose manual retry from organization admin and platform admin screens according to role.
- Monitor Hatchet PostgreSQL health and back it up separately from product D1 databases.

### 18.3 Backups and orchestration availability

- Use D1 Time Travel for point-in-time recovery: 30 days on Workers Paid.
- Export D1 databases to R2 daily for independent and longer retention.
- Back up Hatchet PostgreSQL with encrypted off-host snapshots and, where supported, continuous WAL/PITR retention.
- Retain immutable analysis inputs and outputs according to policy.
- Regularly test D1 and PostgreSQL restore procedures; an untested backup is not a recovery plan.

The initial Hatchet Lite process, host and PostgreSQL instance are single points of failure for background processing. They are not on the synchronous vote path: voting continues and D1 accumulates pending analysis requests during an outage. The production runbook defines the accepted analysis RPO/RTO, restart ordering and how reconciliation rebuilds work from D1 if Hatchet execution history is lost. Heavy Python workers run on separate capacity or under hard CPU/memory limits so clustering cannot starve Hatchet or PostgreSQL.

D1 Time Travel restore is destructive and overwrites the database in place. Production restore requires an incident procedure and explicit approval.

## 19. Observability

Every request and background operation carries:

- `request_id` or `trace_id`;
- `organization_id`;
- `conversation_id` when applicable;
- `participant_analysis_id` when needed, never raw email in normal logs;
- `job_id`, `analysis_input_version`, `source_vote_version`, and `algorithm_version` for analysis.

Monitor:

- vote acceptance/rejection latency and error rate;
- D1 query latency, overload errors and database size;
- analysis-request dispatch delay and latest/published input-version lag;
- Hatchet workflow and task queue, running, retry and failure duration;
- Hatchet engine/API health, PostgreSQL health and worker connectivity;
- Python worker startup, CPU, memory, duration and exit status;
- clustering freshness per active conversation;
- cache hit ratio and invalidation failures;
- private-access denials and anti-bot activation rates.

Platform dashboards show aggregate service health. Organization dashboards expose only that tenant's jobs and failures.

## 20. Deployment environments

Use isolated resources for development, preview/staging and production:

- Cloudflare Workers, D1 databases, R2 buckets and web secrets;
- Hatchet Lite instances and dedicated PostgreSQL databases;
- Hatchet tenants, service tokens and internal API credentials;
- Python worker deployments and algorithm image versions; and
- OAuth redirect URIs and external-provider credentials.

Local development uses Docker Compose for Hatchet Lite, PostgreSQL and the Python worker. Staging and production deploy them on persistent Docker-capable infrastructure with private networking where possible, durable PostgreSQL volumes, TLS for public/control-plane connections, health checks and automated backups. Pin Hatchet server, Python SDK and worker image versions; version workflow/task names or worker labels so old runs retain compatible workers during rollouts. Retries use the job's recorded algorithm version rather than whichever image was deployed most recently. Do not use Hatchet's default development credentials outside local development.

Production data must never be copied into preview environments without an explicit anonymization process. Hatchet workflow payloads must contain identifiers and object references rather than participant vote datasets or secrets.

D1 and application-domain migrations are forward-only during ordinary deployment. Hatchet schema upgrades follow Hatchet's supported upgrade procedure and require a PostgreSQL backup. Destructive migrations require a backup, compatibility rollout and rollback plan.

## 21. Scaling path

1. **Initial:** one control-plane D1, one organization-data D1, R2, one Hatchet Lite control plane with dedicated PostgreSQL and one or more Python worker processes.
2. **Measure:** capture writes/second, query duration, database size, snapshot size, Hatchet queue/dispatch latency and clustering CPU/memory.
3. **Repartition product data only if required:** move a large organization or vote tables to a dedicated D1 database when measured limits justify it.
4. **Scale workers:** increase Python worker replicas and slots while preserving per-conversation concurrency limits.
5. **Scale orchestration:** when Hatchet Lite no longer meets measured availability or throughput needs, migrate to Hatchet's production multi-service Docker Compose or Kubernetes deployment and optionally add RabbitMQ.
6. **Add analytical projections:** precompute platform and organization summaries rather than running cross-tenant operational queries.
7. **Re-evaluate product database:** if a workload needs cross-tenant SQL, larger transactions, or write behavior D1 cannot support, retain Workers and use an external PostgreSQL service through Hyperdrive for that boundary. Hatchet's PostgreSQL must not silently become the product database.

## 22. Decisions requiring validation

| Decision                        | Validation required                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| D1 suitability for peak voting  | Measure indexed vote upserts and metadata writes under realistic bursts                           |
| Five-second coalescing behavior | Load-test continuous/burst voting, duplicate triggers, worker completion races and reconciliation |
| Hatchet Lite deployment         | Validate availability, PostgreSQL backup/restore, upgrades, TLS and expected workflow throughput  |
| Python worker sizing            | Benchmark realistic participant × statement matrices and worker slot counts                       |
| Snapshot format                 | Compare NDJSON and Parquet generation/processing cost                                             |
| Recalculation policy            | Confirm whether every five seconds remains appropriate as clustering cost becomes measurable      |
| Regional data placement         | Legal/privacy requirements and participant geography                                              |
| Authentication providers        | Product, deliverability and organization SSO requirements                                         |
| Outbound email                  | Select provider; Cloudflare is not assumed to provide the complete transactional email service    |
| Analytics retention             | Define operational, research and privacy retention periods                                        |

## 23. Initial implementation sequence

1. Establish the monorepo and Cloudflare deployment skeleton.
2. Implement control-plane organization, identity and membership storage.
3. Implement explicit control-plane and organization-data repositories.
4. Implement public/unlisted/private conversation access policies.
5. Implement statements and idempotent vote submission.
6. Add R2 imports and participant dataset normalization.
7. Add D1 analysis-request/domain-job state, the authenticated internal analysis API and reconciliation trigger.
8. Add local Hatchet Lite and PostgreSQL deployment configuration.
9. Deploy a minimal Python Hatchet worker and verify end-to-end trigger, retry and cancellation behavior.
10. Port clustering behind the versioned Python input/output contract and immutable R2 artifacts.
11. Add atomic D1 publication, participant/report projections and cache policy.
12. Add recovery schedules, failed-job reconciliation, Hatchet/PostgreSQL backups and admin job controls.
13. Run load, restore, tenant-isolation and failure-injection tests before public launch.

## 24. References

- [SvelteKit Cloudflare adapter](https://svelte.dev/docs/kit/adapter-cloudflare)
- [SvelteKit on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/sveltekit/)
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [R2 consistency](https://developers.cloudflare.com/r2/reference/consistency/)
- [Hatchet architecture and guarantees](https://docs.hatchet.run/v1/architecture-and-guarantees)
- [Self-hosting Hatchet](https://docs.hatchet.run/self-hosting)
- [Hatchet Lite deployment](https://docs.hatchet.run/self-hosting/hatchet-lite)
- [Hatchet Python SDK](https://docs.hatchet.run/reference/python/client)
