# Conversation data exports

**Status:** Viewer aggregate JSON/CSV implemented; research and identity exports proposed
**Last updated:** 2026-08-31
**Roadmap:** [Open platform capabilities](./platform-capabilities-roadmap.md)

This document defines a useful, portable, and privacy-classified export system. Juno must not treat
“export” as one generic permission or one CSV assembled directly from database tables.

## Goals

- Let authenticated organization or conversation viewers download aggregate canonical analysis data.
- Let authorized organizations obtain a reproducible pseudonymous research package.
- Use documented, versioned contracts that are independent from Postgres column names.
- Preserve immutable votes, invalidations, joins, provenance, translations, and analysis cutoffs.
- Make sensitive exports asynchronous, expiring, auditable, and authorization-checked at download.

## Existing presentation export

Juno already exports one statement-result visualization as PNG under
[`src/lib/components/export`](../src/lib/components/export). It uses `@zumer/snapdom` to capture a
scaled clone of the rendered card.

That capability is intentionally a presentation export. It does not provide raw data, a conversation
archive, reproducibility metadata, or a server authorization boundary. Keep it as a client-side
presentation utility.

Useful PNG improvements are:

- include conversation/report title, result generation time, vote version, and statement number;
- preserve the viewer-selected translated wording;
- use deterministic filenames; and
- test fonts, logos, high-DPI output, and cross-origin image failures.

PNG availability never implies permission to export participant-level data.

## Export classes

### A. Viewer aggregate analysis exports

These are available only to an authenticated caller with current `report:read` authorization for the
specific conversation. Public participant reports and public report-variant URLs do not grant export
access. They may contain:

- export, report, result, algorithm, and schema versions;
- generation timestamp and aggregate summary counts;
- public cluster labels and aggregate populations;
- statement wording and translations already present in the report;
- overall and per-group agree/disagree/skip counts and percentages; and
- public consensus and group-defining results.

They exclude:

- participant IDs, pseudonyms, and individual projected points by default;
- raw vote rows and flow-card answers;
- source/channel attribution;
- internal report notes and configuration;
- actor, account, membership, and external-participant identifiers;
- email addresses and identifying metadata; and
- private moderation fields.

### B. Organization research exports

This is a record-level, pseudonymous package for independent analysis, reproducibility, and migration.
It may contain:

- conversation lifecycle, languages, and localized surface configuration;
- statements, translations, moderation state, and timestamps;
- flow-card definitions;
- immutable votes and explicit invalidation records;
- generic card submissions and metadata answers;
- export-scoped participant pseudonyms and merge relationships;
- source definitions and first-touch/submission-time provenance;
- canonical input/result versions and aggregate analysis artifacts; and
- a manifest, schemas, checksums, and data dictionary.

It excludes by default:

- Better Auth user and membership IDs;
- names and account email addresses;
- imported external IDs and personal-link tokens;
- access, refresh, ID, session, and resume tokens;
- IP addresses, user agents, and operational logs;
- organization-event actor identities;
- internal secrets; and
- report notes or configurations not required by the selected export purpose.

Free text, participant-authored statements, source channels, and email-card answers may identify a
person even after direct account IDs are removed. This package is **pseudonymous**, not anonymous.
Its UI and manifest must say so.

### C. Identity-bearing participant exports

This is a separate privacy/administrative operation that may join participant records to control-plane
users, memberships, submitted email answers, or future imported external records.

It must not be implemented as an “include identity” checkbox on a research export. It requires:

- a distinct permission and repository method;
- explicit purpose or justification;
- recent authentication;
- prominent data classification;
- short retention;
- audited request, completion, download, cancellation, and deletion; and
- a documented retention and data-subject policy.

Identity-bearing exports are deferred until those foundations exist.

## Authorization

Aggregate download uses the same conversation-scoped `report:read` authorization as the internal
Analysis page. Organization viewers, moderators, admins, and owners qualify, as do active
conversation-scoped viewer and moderator grants for that conversation. Participant-only members,
public report viewers, and outsiders do not.

For later organization exports, adopt explicit permission statements:

```text
conversationData:exportResearch
participantData:exportIdentity
```

If implementation initially reuses `participantData:export`, treat that as a temporary migration
step. Its meaning is too ambiguous for the final security boundary.

Recommended policy:

| Caller                              | Aggregate analysis | Research package |         Identity-bearing |
| ----------------------------------- | -----------------: | ---------------: | -----------------------: |
| Public report viewer                |                 No |               No |                       No |
| Organization or conversation viewer |                Yes |               No |                       No |
| Moderator                           |                Yes |               No |                       No |
| Organization admin                  |                Yes |              Yes |         Product decision |
| Organization owner                  |                Yes |              Yes | Yes after later controls |
| Participant-only member             |                 No |               No |                       No |

Conversation-scoped viewer and moderator grants never imply record-level export permission.
`report:read` is sufficient only for the aggregate canonical-analysis contract; it is not sufficient
for raw votes, answers, source provenance, participant joins, or identity-bearing data.

## Aggregate download routes

These are authenticated administration downloads, so narrow `+server.ts` endpoints are appropriate:

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/export.json
/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/statements.csv
```

They use a privacy-safe export assembler on top of the same unpersonalized canonical-analysis result
resolver as the Analysis page. Each endpoint independently resolves the trusted organization and
conversation and enforces current `report:read`; layout visibility is not authorization. The export
must not call `resolveConversationParticipation(...)`, create a participant, or personalize the map.

Public participant-report and report-variant routes intentionally receive no data-export endpoints in
the first release.

## Organization administration routes

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/exports
/o/[organizationSlug]/admin/conversations/[conversationSlug]/exports/[exportId]/download
```

Use:

- a remote command to request or cancel generation;
- a remote query for status where appropriate;
- a `+server.ts` endpoint for the file download; and
- a request-bound organization export repository from the existing request organization context.

Repository operations are:

```text
listExports
requestResearchExport
requestIdentityExport       later
getExportStatus
authorizeDownload
markDownloaded
cancelExport
expireExport
```

Every operation receives trusted organization/conversation context, derives the actor from the
request, and enforces the exact permission. Routes orchestrate; they do not query organization
Postgres directly.

## Job and storage model

Generate research packages asynchronously. A proposed organization Postgres record is:

```text
conversation_export
- id
- organization_id
- conversation_id
- kind                         research | identity
- status                       queued | processing | ready | failed | expired | cancelled
- schema_version
- requested_by_user_id
- purpose nullable
- input_vote_version
- input_analysis_version
- active_result_id nullable
- object_key nullable
- byte_size nullable
- sha256 nullable
- created_at
- ready_at nullable
- expires_at
- downloaded_at nullable
- failed_code nullable
```

Requirements:

- Freeze input cutoffs when the request is accepted.
- Assemble one internally consistent snapshot.
- Include invalidated ledger rows with explicit validity/effectiveness data rather than deleting them.
- Store generated packages beneath non-public object keys in organization asset storage.
- Treat object keys as locations, never authorization credentials.
- Recheck current organization permission at download time.
- Stream generation and download; do not load a complete large package into route memory.
- Expire both the database authorization record and object on schedule.
- Keep stable failure codes while excluding sensitive failure detail from browser responses.

Viewer aggregate JSON/CSV can be streamed on demand when bounded by the existing analysis contract.
It does not need a durable export-job row.

## Portable research package

The canonical research format is a ZIP containing versioned JSON/NDJSON plus convenience CSV views:

```text
manifest.json
README.txt
schemas/*.schema.json
conversation.json
statements.ndjson
statement-translations.ndjson
flow-cards.ndjson
participants.ndjson
participant-merges.ndjson
votes.ndjson
vote-invalidations.ndjson
card-submissions.ndjson
metadata-answers.ndjson
sources.ndjson
participant-attributions.ndjson
analysis-result.json
checksums.sha256
csv/*.csv
```

Not every file must appear when its dataset is excluded. The manifest lists included files and counts.

### Contract rules

- UTF-8 throughout.
- RFC 3339 UTC timestamps.
- Canonical BCP 47 language tags.
- JSON Schema draft 2020-12.
- NDJSON for unbounded record collections.
- RFC 4180 quoting for CSV.
- Formula-escape spreadsheet cells beginning with `=`, `+`, `-`, or `@`.
- JSON/NDJSON are canonical for nested and discriminated flow-card answers; CSV is convenience only.
- IDs are opaque strings and never expose storage meaning.
- Nullability is explicit.
- Export schemas are versioned independently from application migrations and database columns.
- Unknown contract fields are rejected by compatibility fixtures until the schema version changes.

`manifest.json` records:

- export schema and Juno product versions;
- generation time and privacy classification;
- organization/conversation opaque package identifiers;
- vote and analysis cutoffs;
- active result/algorithm versions where included;
- included datasets, row counts, filenames, media types, and SHA-256 hashes; and
- whether invalidated records and free-text fields are present.

### Participant pseudonyms

Use random export-scoped participant keys by default. They preserve joins within one package without
making unrelated exports directly linkable.

Stable cross-export pseudonyms may be considered later as an explicit research option with a clear
reidentification warning and separate policy.

## Delivery status

Implemented:

1. Existing statement PNG export.
2. Privacy-safe, viewer-authorized canonical analysis JSON and normalized statement CSV.

Next:

1. Add one asynchronous pseudonymous research ZIP for a single conversation.
2. Defer identity-bearing and organization-wide exports.

The research MVP includes:

- conversation configuration and localized surface content;
- statements and translations;
- flow cards;
- votes and invalidations;
- card submissions and metadata answers;
- export-scoped participant joins and merges;
- sources and participant/submission attribution; and
- one canonical published analysis snapshot plus its cutoffs.

It excludes Better Auth identity joins, organization-event actors, report administration notes,
transient exploratory runs, operational logs, credentials, and future imported-participant identity.

## Audit, privacy, and delivery headers

- Audit request, ready, failed, downloaded, cancelled, and expired transitions.
- Organization events contain export ID, kind, schema version, classification, and safe counts—not
  object keys, filenames, participant mappings, or archive contents.
- Never log archive contents, answers, email addresses, channel strings, or pseudonym mappings.
- Research and identity downloads use `Cache-Control: private, no-store`.
- Downloads set `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- Expiry is enforced both by the repository and object cleanup.
- Apply explicit row/byte limits and report estimated size before generation where possible.
- Validate every serialized record against the export contract rather than dumping database JSON.

## Validation

### Aggregate exports

- Anonymous users, participant-only members, and public report viewers cannot export.
- Organization viewers and higher roles can export every conversation they can read.
- Conversation-scoped viewer and moderator grants can export only their granted conversation.
- Revoked or cross-tenant access fails at the endpoint boundary.
- JSON contains no participant IDs, projected points, sources, internal report configuration, or notes.
- The export uses the exact canonical result selected by the internal Analysis page.
- Percentages, counts, translations, and schema metadata match the rendered analysis.
- CSV is correctly quoted, formula-escaped, and UTF-8 encoded.

### Research exports

- Conversation grants cannot create research exports.
- Cross-tenant export IDs and downloads fail without disclosure.
- A caller who loses permission cannot download an already-generated package.
- Snapshot versions, counts, and hashes are reproducible.
- Invalidated votes remain represented but are not counted as effective.
- Participant and merge joins work without leaking canonical database IDs.
- Flow-card answer discriminators validate against versioned schemas.
- Package checksums and JSON Schemas validate independently.
- Expired and cancelled exports cannot be downloaded.
- Better Auth identities never enter the research MVP.
- Audit events expose no storage location or sensitive content.
- Representative large exports generate and download with bounded memory.

### Identity exports

Before enabling later identity-bearing exports, prove recent authentication, explicit purpose,
separate permission, short retention, audit completeness, and the complete data-subject/retention
policy.

## Likely implementation files

```text
src/lib/public-report/contracts.ts
src/lib/server/repositories/analysis-results.ts
src/lib/server/repositories/request-organizations.ts
src/lib/server/repositories/conversation-exports.ts
src/lib/server/auth-permissions.ts
src/lib/server/db/organization/conversation-exports.schema.ts
src/lib/server/db/organization/schema.ts
src/lib/server/db/organization/votes.schema.ts
src/lib/server/db/organization/metadata-answers.schema.ts
src/lib/components/export/
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/exports/
src/routes/(org)/o/[organizationSlug]/(reporting)/c/[conversationSlug]/report/
```

## Open decisions

- Approve final research and identity permission names.
- How long are generated research packages retained?
- Which free-text and email answer types are included by default?
- Is one canonical analysis result enough for the MVP package?
- Which package size requires splitting or an alternative delivery mechanism?
- When are stable cross-export pseudonyms justified?
- What recent-authentication interval and purpose vocabulary govern identity exports?

## Related documents

- [Access control](./access-control.md)
- [Conversation reports](./conversation-reports.md)
- [Analysis and clustering](./analysis-clustering.md)
- [Conversation administration](./conversation-administration.md)
- [Iframe conversation voting](./conversation-iframe-voting.md)
