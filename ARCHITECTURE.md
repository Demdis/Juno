# Juno Architecture

Juno is a multitenant participant voting and deliberation platform. Organizations create
conversations, distribute them publicly or privately, collect participant votes and metadata, and
publish reports describing agreement, disagreement, and participant clusters.

This document describes how the system is built today and the rules that keep it correct. Feature
behavior lives in the documents linked from each section.

## 1. System overview

```text
Participant / admin / embedding site
  │ HTTPS (reverse proxy)
  ▼
SvelteKit on Node (adapter-node) ──────▶ PostgreSQL: juno_control, juno_organization
  │        │                              product data, votes, analysis outbox, results
  │        └──▶ asset storage (local filesystem or S3-compatible bucket)
  │ trigger: identifiers + version cutoff only
  ▼
Hatchet Lite ◀──────────────────────────▶ PostgreSQL: juno_hatchet (workflow state)
  │ gRPC task dispatch
  ▼
Python analysis worker (services/analysis-worker)
  ├──▶ juno_organization: load vote cutoff, write artifacts, projections, publication
  └──▶ POST /api/internal/live/published (tells the web app a result was published)
```

| Concern            | Implementation                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------- |
| Web application    | SvelteKit (Svelte 5 runes, remote functions) on `@sveltejs/adapter-node`                                        |
| Relational data    | PostgreSQL via postgres.js and Drizzle ORM; two databases, see §3                                               |
| Authentication     | Better Auth in the control database; email/password, OAuth/MCP provider                                         |
| Asset storage      | Local filesystem by default, any S3-compatible bucket when `JUNO_S3_*` is set                                   |
| Live updates       | In-process topic bus; PostgreSQL `LISTEN/NOTIFY` across instances (§7)                                          |
| Background work    | Self-hosted Hatchet Lite with a Python worker (§8)                                                              |
| Outbound email     | Resend (optional in development)                                                                                |
| AI providers       | Statement moderation (Typesafe), summaries and translation (Google, OpenRouter, Azure Translator); all optional |
| Interface language | Paraglide message domains; organization content has its own translation model                                   |
| Observability      | evlog wide events locally and in production, Sentry for errors and traces                                       |

Local development runs PostgreSQL and Hatchet Lite with Docker Compose and the app with `pnpm dev`;
see [development.md](./docs/development.md). Release images are built with `./publish`; deployment
lives outside this repository ([publishing.md](./docs/publishing.md), [deploy.md](./docs/deploy.md)).

## 2. Principles

1. **Every resource has a tenant.** Conversations, statements, participants, votes, sources,
   reports, and analysis jobs belong to exactly one organization.
2. **The control plane is separate from tenant data.** Identity and tenant routing never depend on
   scanning tenant data.
3. **State has one owner.** Organization PostgreSQL is authoritative for product data and
   publication state; `juno_hatchet` is authoritative only for workflow execution. Caches are
   disposable.
4. **The server derives trust.** Organization IDs, participant IDs, permissions, progress and
   next-state choices are resolved on the server, never accepted from the browser.
5. **Heavy computation is asynchronous.** Requests persist votes and analysis intent; clustering
   runs in the Python worker.
6. **Asynchronous work is idempotent and versioned.** Hatchet delivers at least once; every task and
   publication tolerates retries, and results record the exact input and algorithm versions.
7. **History is preserved.** Durable mutations append typed organization events; ledgers stay
   immutable and deletion is soft where history matters.

## 3. Data and tenancy

Two PostgreSQL databases with separate Drizzle schemas and migrations:

```text
juno_control        (src/lib/server/db/control,       drizzle/control)
  users, sessions and accounts (Better Auth)
  organizations, memberships, invitations, roles
  organization applications, platform feedback, OAuth clients for admin MCP

juno_organization   (src/lib/server/db/organization,  drizzle/organization)
  conversations, settings, surface content, access rules, embeds
  statements, translations and moderation
  participants, metadata answers, sources, attribution, ambassadors
  votes and invalidations
  analysis requests, jobs, artifacts, results, publication pointers
  saved reports and organization events
```

`organization_id` is present on every tenant-owned row and index that needs tenant scoping, even
though one database holds all tenants. That is defense in depth and keeps a later split possible.
No request joins control and organization data implicitly: the application resolves trusted
organization context from the control database first, then runs explicitly scoped organization
queries.

Code reaches data only through repositories, never ad hoc queries in routes:

- organization administration: `createRequestOrganizationsRepository(event)` /
  `createRequestOrganizationsContext(event)`;
- participant flow: `resolveConversationParticipation(...)` and the participant conversation
  repository;
- platform administration: the separate platform-admin repository.

These boundaries stay separate. See [access-control.md](./docs/access-control.md),
[conversation-administration.md](./docs/conversation-administration.md) and
[conversation-voting.md](./docs/conversation-voting.md).

## 4. Roles and authorization

- **Platform administrator:** manages organizations, applications and platform configuration.
- **Organization owner/admin and narrower roles:** manage one organization's members,
  conversations, distribution and reports.
- **Participant:** no administration permissions.

Every load, action, remote function and endpoint authorizes itself; parent layouts provide
rendering context, not proof of authorization. Each protected request:

1. authenticates the session;
2. resolves the active organization from trusted membership and routing data;
3. loads the resource and verifies its `organization_id`;
4. enforces the role or conversation access policy;
5. records sensitive operations as events.

Never authorize from a client-supplied organization ID, asset key or cached response.

## 5. Conversation access

| Mode            | Listed publicly | Link sufficient | Sign-in required |
| --------------- | --------------- | --------------- | ---------------- |
| Public listed   | Yes             | Yes             | Configurable     |
| Public unlisted | No              | Yes             | Configurable     |
| Private         | No              | No              | Yes              |

Anonymous participants get an opaque signed participant cookie. When an anonymous participant signs
in, the server performs one explicit merge that preserves vote uniqueness. Conversations can also be
embedded on approved external domains ([conversation-iframe-voting.md](./docs/conversation-iframe-voting.md)).

## 6. Voting

```text
Participant → remote command
  → resolve conversation, tenant and participation
  → validate the submitted card against canonical state
  → transaction: vote upsert, version bump, analysis request/outbox upsert
  → after commit: invalidate live topics; trigger Hatchet if this vote opened a window
  → return the complete next state
```

Invariants:

- A participant has at most one current vote per statement; the unique constraint is the final
  guard against duplicates.
- Stored values are `agree`, `disagree` and `skip`; labels are presentation only.
- Accepted votes are numbered with a monotonic conversation `vote_version`.
- Every mutation that changes analysis input (votes, invalidations, participant merges) advances
  `analysis_input_version`.
- The server, not the client, decides the next card. Initial reads load only the current card.
- Participant and external identifiers never appear in public reports.

## 7. Live updates and caching

The web process keeps a topic bus for conversation activity and publication changes. Mutations
invalidate topics after commit; connected live queries reload canonical state from PostgreSQL. The
bus carries no domain payloads.

With one web process the bus is in memory. With several instances, such as during a blue-green
release, set `JUNO_LIVE_UPDATES=postgres` on every instance: mutations also send a payload-free
`NOTIFY` and each instance refreshes its local subscribers. See
[web-instance-overlap.md](./docs/web-instance-overlap.md).

Public conversation reads use a short-lived per-process response cache. Assets (logos, covers,
avatars) are served from versioned URLs so they can be cached indefinitely. Personalized, private
and draft responses are never shared-cacheable.

## 8. Analysis and clustering

```text
vote commit → conversation_analysis_request (5-second coalescing window)
  → Hatchet workflow { organizationId, conversationId, windowId, eligibleAt, target versions }
  → Python worker waits for eligibleAt, re-reads the request row
  → loads votes with vote_version ≤ target cutoff
  → runs Themis (sparse filters, PCA, k-means, coefficients, ranks)
  → writes job, attempt, artifacts, cluster_result_* projections
  → atomically moves conversation_analysis_publication to the new result
  → notifies the web app, which invalidates the publication topic
```

- The analysis request is written in the same transaction as the vote, so a failed Hatchet call
  delays analysis but never loses it. The worker reconciles pending windows whose trigger was lost.
- Hatchet payloads contain identifiers and version cutoffs, never vote data or secrets. Hatchet has
  no credentials for product databases; the worker uses `ORGANIZATION_DATABASE_URL`.
- A job identity is organization + conversation + analysis input version + algorithm version +
  publication generation. Duplicate deliveries reuse it.
- Publication is fenced: a result never replaces a newer published input or algorithm generation,
  and readers select projections through the active-result pointer, so partial writes are never
  visible.
- The worker authenticates to `POST /api/internal/live/published` with `ANALYSIS_WORKER_SECRET`.

Tables, version model and inspection queries are in
[analysis-clustering.md](./docs/analysis-clustering.md); saved reports and filters in
[conversation-reports.md](./docs/conversation-reports.md) and
[cohort-analysis.md](./docs/cohort-analysis.md). The original algorithm is preserved in
`reference/themis-clustering/`.

## 9. Privacy

- Public analysis identifiers are separate from login identities and external participant IDs.
- Clustering receives only the fields the algorithm needs.
- Statements are moderated before public display; AI moderation is advisory.
- Durable administrative changes append typed organization events.
- Private datasets used for local development stay out of Git and are restored only into local
  databases ([development.md](./docs/development.md)).

## 10. Reliability

- Vote writes are idempotent through uniqueness constraints; analysis requests coalesce repeated
  signals and keep the latest target version.
- Hatchet retries with bounded backoff and timeouts. Product-visible failures are recorded on the
  domain job (`insufficient-data`, `failed`) without moving the publication pointer.
- Migrations are forward-only and reviewed. Deployment runs `/migrate.sh` once, under a PostgreSQL
  advisory lock, before new instances start; `release-policy.json` pins the reviewed migration
  fingerprint ([publishing.md](./docs/publishing.md)).
- Hatchet Lite is not on the vote path: if it is down, voting continues and requests accumulate
  until it recovers.
- Back up `juno_control`, `juno_organization` and `juno_hatchet` and test restores. Backup
  procedures belong to the deployment repository, not this one.

## 11. Observability

Every request emits one evlog wide event with request, organization and conversation context; the
analysis worker logs job identity and versions. Unexpected errors go to Sentry, tagged by
environment. Use `./dev-cli logs` locally. See [logging.md](./docs/logging.md).

## 12. Open questions

| Question                   | What would settle it                                                 |
| -------------------------- | -------------------------------------------------------------------- |
| Peak voting capacity       | Load tests of vote upserts and live fan-out (`pnpm stress:voting`)   |
| Five-second coalescing     | Burst tests with duplicate triggers, worker races and reconciliation |
| Hatchet Lite at production | Availability, upgrade and restore drills at expected workflow volume |
| Worker sizing              | Benchmarks of realistic participant × statement matrices             |
| Recalculation cadence      | Whether five seconds stays appropriate as clustering cost grows      |
| Data residency             | Legal and privacy requirements for participant data                  |
| Retention                  | Operational, research and privacy retention periods                  |

## 13. References

- [Hatchet architecture and guarantees](https://docs.hatchet.run/v1/architecture-and-guarantees)
- [Hatchet Lite](https://docs.hatchet.run/self-hosting/hatchet-lite)
- [Hatchet Python SDK](https://docs.hatchet.run/reference/python/client)
- [SvelteKit Node adapter](https://svelte.dev/docs/kit/adapter-node)
- [Better Auth](https://www.better-auth.com/docs)
