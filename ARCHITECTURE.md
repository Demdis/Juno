# Juno Platform Architecture

**Status:** Draft  
**Last updated:** 2026-08-13  
**Scope:** Initial architecture for the Themis 3.0 reimplementation

## 1. Purpose

Juno is a multitenant participant voting and deliberation platform. Organizations create conversations, distribute them publicly or privately, collect participant votes and metadata, and publish reports describing agreement, disagreement, and participant clusters.

This document defines the proposed Cloudflare-based architecture for:

- the SvelteKit web application and API;
- multitenant organization and access boundaries;
- relational, object, and cached data;
- asynchronous vote processing and clustering;
- reliability, recovery, security, and observability.

It is a planning document, not a final implementation specification. Decisions marked **Validate** must be confirmed through a prototype or load test.

## 2. Goals

- Run the application and its primary data infrastructure on Cloudflare.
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
3. **The database is authoritative.** Caches and generated artifacts are disposable projections, not sources of truth.
4. **Public and private delivery are separate paths.** Private content never becomes public merely because an object URL or cache key is known.
5. **Heavy computation is asynchronous.** Request Workers validate votes and notify the conversation coordinator; Containers perform clustering.
6. **All asynchronous operations are idempotent.** Alarms and Workflow steps can be retried.
7. **Analysis is versioned.** Results identify the exact vote-data and algorithm versions that produced them.
8. **Start simple behind stable boundaries.** Storage adapters and job contracts must allow later repartitioning without rewriting product logic.

## 5. System context

```text
┌───────────────────┐       ┌────────────────────────┐
│ Participant/Admin │──────▶│ SvelteKit on Workers   │
│ browser or iframe │◀──────│ UI, API, auth, SSR     │
└───────────────────┘       └───────────┬────────────┘
                                        │
                 ┌──────────────────────┼─────────────────────┐
                 │                      │                     │
                 ▼                      ▼                     ▼
         ┌──────────────┐       ┌──────────────┐      ┌──────────────┐
         │ D1 databases │       │ R2 objects   │      │ CDN / Cache  │
         │ source data  │       │ files/results│      │ public HTTP  │
         └──────┬───────┘       └──────┬───────┘      └──────────────┘
                │                      │
                │                input/output
                ▼                      │
         ┌──────────────┐              │
         │ Conversation │              │
         │ coordinator  │              │
         │ (5 s alarm)  │              │
         └──────┬───────┘              │
                ▼                      │
         ┌──────────────┐              │
         │ Workflow     │──────────────┤
         └──────┬───────┘              │
                ▼                      ▼
         ┌─────────────────────────────────────┐
         │ Cloudflare Container                │
         │ clustering and report computation   │
         └─────────────────────────────────────┘
```

## 6. Cloudflare services

| Concern               | Service                 | Responsibility                                                                                    |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
| Web application       | Workers + Static Assets | SvelteKit UI, SSR, API, authentication and authorization                                          |
| Relational data       | D1                      | Organizations, conversations, statements, votes, access rules, report metadata and job state      |
| Blob storage          | R2                      | Imports, attachments, clustering snapshots/results, exports and generated reports                 |
| HTTP caching          | Cache API/CDN           | Public directory, public conversation pages and public reports                                    |
| Analysis scheduling   | Durable Objects         | One coordinator per conversation that coalesces vote activity into five-second processing windows |
| Durable orchestration | Workflows               | Snapshot, compute, validate, publish, retry and recovery steps                                    |
| Heavy compute         | Containers              | CPU/memory-intensive clustering in a full Linux runtime                                           |
| Secrets               | Workers Secrets         | OAuth, email and service credentials                                                              |
| Observability         | Workers Logs/Analytics  | Request, coordinator, workflow, container and error telemetry                                     |

## 7. Repository layout

The proposed initial layout is:

```text
apps/
  web/                       SvelteKit application
workers/
  jobs/                      scheduled reconciliation
  analysis-workflow/         clustering workflow
containers/
  clustering/                clustering service and Dockerfile
packages/
  contracts/                 coordinator, workflow and result schemas
  data/                      repositories, migrations and tenant routing
  auth/                      identity and authorization policies
  observability/             structured logging and tracing helpers
docs/
  decisions/                 architecture decision records
```

Use `@sveltejs/adapter-cloudflare` with Workers Static Assets. The deprecated `adapter-cloudflare-workers` package must not be used.

Background handlers should be deployed separately from the SvelteKit-generated Worker. This keeps web deploys independent from coordination, workflow, and compute deploys.

## 8. Multitenancy

### 8.1 Tenant identity

`organization_id` is the tenant identifier. It is immutable and must be present in:

- authenticated organization context;
- every tenant-owned database record;
- coordinator and workflow payloads;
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
- Every accepted mutation records a monotonic conversation vote-data version.
- Anti-bot-rejected votes are recorded as security events but not counted as accepted votes.
- Participant and external dataset identifiers are never exposed in public report data.

### 10.3 D1 consistency

Do not enable D1 read replication initially. Juno is primarily an EU-local application, and the additional replica/session complexity is not justified yet.

Keep queries tenant-scoped, indexed, and short because each D1 database executes them serially. Use normal D1 transactions/batches for vote writes, version increments, authorization changes and job claiming. Reconsider replication only if measured user latency requires it.

## 11. R2 object layout

Use shared environment-specific buckets with tenant-prefixed immutable keys:

```text
imports/{organizationId}/{datasetId}/{version}/original.xlsx
imports/{organizationId}/{datasetId}/{version}/normalized.ndjson
attachments/{organizationId}/{conversationId}/{assetId}/{version}
analysis/{organizationId}/{conversationId}/{voteVersion}/{algorithmVersion}/input.ndjson
analysis/{organizationId}/{conversationId}/{voteVersion}/{algorithmVersion}/result.json
reports/{organizationId}/{reportId}/{version}/report.pdf
exports/{organizationId}/{exportId}/{version}/participants.csv
backups/d1/{databaseId}/{timestamp}.sql
```

R2 Worker/S3 access is strongly consistent. Public CDN caching can serve stale overwritten objects, so published artifacts use immutable versioned keys. A D1 row points to the currently active object version.

Private objects are read through an authenticated Worker. Do not expose a public R2 URL for private imports, reports, participant exports, or analysis snapshots.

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

1. write the immutable R2/result version;
2. commit the active version pointer in D1;
3. invalidate or advance public cache keys;
4. emit a publication audit event.

If invalidation fails, retry it asynchronously. Correctness comes from versioned keys, not perfect purge delivery.

## 13. Vote submission flow

```text
Participant
  → SvelteKit vote endpoint
  → resolve conversation and tenant
  → authenticate or validate anonymous session
  → check private access when applicable
  → anti-bot and idempotency checks
  → transactional vote upsert and version increment in D1
  → signal the conversation coordinator with the committed vote version
  → return accepted vote and progress
```

The request does not wait for clustering. D1 stores votes and remains the source of truth. The Durable Object stores no vote records.

After the D1 commit, the Worker signals one `ConversationCoordinator` Durable Object keyed by `conversationId`. The coordinator keeps only scheduling state: the latest committed vote version it has seen, whether a five-second alarm is armed, and whether analysis is already active.

The database unique constraint remains the final protection against duplicate votes. Initial anti-bot checks can use D1 timestamps; move short-lived participant rate state elsewhere only if measurements show that it is necessary.

## 14. Clustering pipeline

### 14.1 Trigger policy

Analysis may be requested by:

- an active conversation receiving accepted votes during a five-second processing window;
- an organization administrator;
- conversation closure;
- an algorithm-version migration;
- scheduled reconciliation.

The conversation coordinator implements a fixed-window throttle, not a trailing debounce:

1. The first accepted vote after an idle period arms an alarm for five seconds later.
2. Further votes update `latestVoteVersion` but do not create another alarm and do not push the existing alarm later.
3. When the alarm fires, the coordinator starts at most one Workflow for the latest committed vote version.
4. If analysis is already running, the coordinator records that newer data exists but does not stack another Workflow.
5. When the active Workflow completes, newer votes cause one new five-second window to be armed.

Under continuous voting this produces at most one scheduling decision every five seconds while ensuring that activity cannot postpone processing forever.

The Workflow request is a small reference, not a vote dataset:

```json
{
	"organizationId": "org_123",
	"conversationId": "conv_456",
	"requestedVoteVersion": 1842,
	"reason": "vote-window"
}
```

Durable Object alarms and Workflow steps may be retried, so deterministic job identity and idempotent publication are still required.

### 14.2 Workflow

Use a deterministic workflow/job identity derived from:

```text
organizationId + conversationId + voteVersion + algorithmVersion
```

The Workflow performs:

1. **Claim:** create or retrieve the idempotent job row.
2. **Snapshot:** export a stable vote-data version to an immutable R2 key.
3. **Compute:** invoke a Container with object references and a job-scoped credential/token.
4. **Validate:** verify schema, input version, algorithm version and minimum privacy thresholds.
5. **Publish:** store immutable results and atomically advance the active-result pointer.
6. **Project:** update compact D1 report tables and public read models.
7. **Invalidate:** refresh public caches.
8. **Complete:** record timings, resource usage and outcome.

Each Workflow step is independently retriable. Side effects use deterministic keys or compare-and-set checks.

### 14.3 Container contract

The clustering Container receives:

```json
{
	"jobId": "...",
	"organizationId": "...",
	"conversationId": "...",
	"voteVersion": 1842,
	"algorithmVersion": "2026-08-a",
	"inputObjectKey": "analysis/.../input.ndjson",
	"outputObjectKey": "analysis/.../result.json"
}
```

The Container:

- runs the versioned algorithm in a reproducible image;
- reads only the requested snapshot;
- writes only to the job-scoped output location;
- emits progress and structured logs;
- returns a compact completion manifest;
- does not decide which result becomes public.

The Workflow—not the Container—owns publication authority.

### 14.4 Stale computations

New votes may arrive while a job runs. A completed result remains valid for its recorded vote version, but it must never overwrite a newer active result.

After completion:

- publish it if it is newer than the active result;
- mark it with its actual vote version and generation time;
- notify the conversation coordinator of the processed version;
- arm one new five-second window when a newer committed vote version exists.

## 15. Scheduled work

Use directly scheduled Workflows or a dedicated Cron Worker for:

- finding dirty conversations with no active job;
- retrying failed cache invalidation;
- refreshing active public reports;
- expiring private invitations and participant links;
- exporting D1 backups to R2;
- retention and cleanup policies;
- reconciling jobs stuck beyond their expected duration.

Cron is a recovery/reconciliation mechanism, not the sole record that work exists. Durable job state lives in D1/Workflows.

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
- Conversation coordinators coalesce activity and tolerate repeated signals and alarm retries.
- Workflow instances use deterministic IDs.
- R2 inputs and outputs use immutable deterministic keys.
- Publishing uses a monotonic result-version check.

### 18.2 Retries and dead letters

- Retry transient Workflow and Container failures with bounded exponential backoff.
- Record terminal failures in D1 for reconciliation and manual retry.
- Preserve failed analysis artifacts and logs for diagnosis.
- Expose manual retry from organization admin and platform admin screens according to role.

### 18.3 Backups

- Use D1 Time Travel for point-in-time recovery: 30 days on Workers Paid.
- Export D1 databases to R2 daily for independent and longer retention.
- Retain immutable analysis inputs and outputs according to policy.
- Regularly test restore procedures; an untested backup is not a recovery plan.

D1 Time Travel restore is destructive and overwrites the database in place. Production restore requires an incident procedure and explicit approval.

## 19. Observability

Every request and background operation carries:

- `request_id` or `trace_id`;
- `organization_id`;
- `conversation_id` when applicable;
- `participant_analysis_id` when needed, never raw email in normal logs;
- `job_id`, `vote_version`, and `algorithm_version` for analysis.

Monitor:

- vote acceptance/rejection latency and error rate;
- D1 query latency, overload errors and database size;
- coordinator alarm delay, active state and latest/processed vote-version lag;
- Workflow queued/running/failed duration;
- Container startup, CPU, memory, duration and exit status;
- clustering freshness per active conversation;
- cache hit ratio and invalidation failures;
- private-access denials and anti-bot activation rates.

Platform dashboards show aggregate service health. Organization dashboards expose only that tenant's jobs and failures.

## 20. Deployment environments

Use separate Cloudflare resources for development, preview/staging, and production:

- Workers and Workflows;
- D1 databases;
- R2 buckets;
- Durable Object namespaces;
- secrets and OAuth redirect URIs.

Production data must never be copied into preview environments without an explicit anonymization process.

Database migrations are forward-only during ordinary deployment. Destructive migrations require a backup, compatibility rollout, and rollback plan.

## 21. Scaling path

1. **Initial:** one control-plane D1, one organization-data D1, R2, conversation coordinators, Workflows and one clustering Container configuration.
2. **Measure:** capture writes/second, query duration, database size, snapshot size and clustering CPU/memory.
3. **Repartition only if required:** move a large organization or vote tables to a dedicated D1 database when measured limits justify it.
4. **Parallelize analysis:** raise Container instances and partition independent conversation jobs.
5. **Add analytical projections:** precompute platform and organization summaries rather than running cross-tenant operational queries.
6. **Re-evaluate database:** if a workload needs cross-tenant SQL, larger transactional databases, or write behavior D1 cannot support, retain Workers and use an external PostgreSQL service through Hyperdrive for that boundary.

## 22. Decisions requiring validation

| Decision                         | Validation required                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| D1 suitability for peak voting   | Measure indexed vote upserts and metadata writes under realistic bursts                        |
| Five-second coordinator behavior | Load-test continuous and burst voting, Workflow completion races and alarm retries             |
| Clustering instance size         | Benchmark realistic participant × statement matrices                                           |
| Snapshot format                  | Compare NDJSON and Parquet generation/processing cost                                          |
| Recalculation policy             | Confirm whether every five seconds remains appropriate as clustering cost becomes measurable   |
| Regional data placement          | Legal/privacy requirements and participant geography                                           |
| Authentication providers         | Product, deliverability and organization SSO requirements                                      |
| Outbound email                   | Select provider; Cloudflare is not assumed to provide the complete transactional email service |
| Analytics retention              | Define operational, research and privacy retention periods                                     |

## 23. Initial implementation sequence

1. Establish the monorepo and Cloudflare deployment skeleton.
2. Implement control-plane organization, identity and membership storage.
3. Implement explicit control-plane and organization-data repositories.
4. Implement public/unlisted/private conversation access policies.
5. Implement statements and idempotent vote submission.
6. Add R2 imports and participant dataset normalization.
7. Add the per-conversation five-second coordinator and durable analysis job state.
8. Deploy a minimal Workflow and test Container invocation.
9. Port or implement clustering behind the versioned Container contract.
10. Add public report projections and cache policy.
11. Add recovery schedules, failed-job reconciliation and admin job controls.
12. Run load, restore, tenant-isolation and failure-injection tests before public launch.

## 24. References

- [SvelteKit Cloudflare adapter](https://svelte.dev/docs/kit/adapter-cloudflare)
- [SvelteKit on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/sveltekit/)
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [R2 consistency](https://developers.cloudflare.com/r2/reference/consistency/)
- [Durable Object alarms](https://developers.cloudflare.com/durable-objects/api/alarms/)
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- [Workflow triggers and schedules](https://developers.cloudflare.com/workflows/build/trigger-workflows/)
- [Cloudflare Containers](https://developers.cloudflare.com/containers/)
- [Containers limits](https://developers.cloudflare.com/containers/platform-details/limits/)
