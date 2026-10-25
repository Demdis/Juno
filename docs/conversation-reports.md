# Conversation analysis and report variants

**Status:** Workflow implemented on `main` (not yet released); verified locally end to end
**Last updated:** 2026-10-22

This document defines the conversation reporting surfaces, managed report variants, and private
on-demand exploratory runs. It extends the canonical analysis described in
[analysis-clustering.md](./analysis-clustering.md).
Authorization follows [access-control.md](./access-control.md), and conversation administration
continues to follow [conversation-administration.md](./conversation-administration.md).

## Current scope and verification

The current direction follows [DECISIONS](./reviews/2026-10-17/DECISIONS.md) and tickets
[07](./reviews/2026-10-17/tickets/07-analysis-configure-run-save.md),
[09](./reviews/2026-10-17/tickets/09-named-report-management.md), and
[10](./reviews/2026-10-17/tickets/10-opt-in-report-card-output.md). Core workspace, save, named-list,
and opt-in output paths are implemented across UI, server, repository, and worker layers. A fresh
configure → worker run → inspect → save → public/private access → rename → delete journey was
verified locally on 2026-10-22; current evidence lives in the
[review ledger](./reviews/2026-10-17/LEDGER.md). Release 0.1.21 contains only the schema for this
workflow, not the workflow itself.

Saved-report freshness/regeneration, changed-but-not-rerun inputs, and the exact scope of quick
source/ambassador edits remain unresolved product questions. Existing frozen run cutoffs, immutable
revisions, publication pointers, and worker refresh mechanisms below do not decide whether saved
reports should freeze or refresh. Nonvoter/missing-answer treatment (including cards with no answers
and unclustered opinions) also remains open; current worker behavior is not a settled product policy.

## Ambassador own-source report

An ambassador with an active assignment can create **one** report of their own contribution from
their ambassador overview ("My report"). The server derives everything except the click:

- configuration is `{ sourceIds: [assignment source] }`; there are no filters, weights, or output
  cards to choose, and no request field can change the source;
- visibility is public by link, so the standalone `/c/{conversation}/reports/{locator}` page can be
  shared without administration access;
- `conversation_report.ambassador_assignment_id` links the report to the assignment, and the partial
  unique index `conversation_report_ambassador_assignment_uidx` (migration 0023) allows only one live
  report per assignment; a repeated or concurrent create returns the existing report;
- nothing is precomputed when an ambassador or source is added.

The report is live (decided 2026-10-22): like every configured report, it is re-queued by the
`request_configured_report_analysis` trigger whenever the canonical analysis is requested and
regenerated about a minute later. Administrators see it in Reports with an "Ambassador report"
label and can rename, change visibility, or delete it; deleting frees the ambassador to create a new
one.

## Product model

Juno has three reporting concepts in this plan:

1. **Canonical participant report** is the existing report at
   `/o/[organizationSlug]/c/[conversationSlug]/report`. It follows the conversation's existing access
   and lifecycle rules, may personalize the cluster map for the current participant, and remains
   otherwise unchanged.
2. **Analysis** is the organization-administration configure/run/inspect workspace at
   `/o/[organizationSlug]/admin/conversations/[conversationSlug]/report`. It is authorized with
   `report:read` for reads and `report:edit` for runs and saving. It does not create or personalize a
   participant. Configure source/cohort criteria, card-answer filters, and statement weights before
   explicitly running; no filters means the whole eligible, authorized dataset. Inspect the result,
   then save its server-resolved input configuration as a named report. The internal surface includes
   canonical statistics, source attribution and per-group source distribution,
   the unpersonalized cluster map, group-defining and consensus statements, and statement-level
   vote breakdowns. Source analytics additionally require organization `source:read`.
3. **Report variants** are stable, shareable views belonging to one conversation. A conversation can
   have zero or more named variants, managed in a separate compact **Reports** list. Each has its
   own stable random URL and visibility. Name, visibility, and output-selection edits are
   presentation-only and do not queue a numerical rerun.

An explanatory report is a separate future product and is outside this plan.

## Current workflow scope

The current local implementation includes:

- a new **Reports** tab in conversation administration;
- creation of any number of report variants for a conversation;
- a stable random URL for each report;
- public/private visibility; reports saved from Analysis start **private** (decided 2026-10-22);
- report names instead of a separate product-facing internal-note field;
- compact list, open, copy-link, lightweight edit, and delete controls;
- versioned JSONB configuration initialized to an empty object;
- soft deletion with no restore operation;
- unpersonalized rendering of the latest canonical publication for empty configurations;
- source-touch participant filtering and per-statement PCA contribution weights;
- immutable configuration revisions, report-specific runs, and isolated publication pointers;
- existing report-input scheduling and approximately one-minute dirty-input refresh mechanisms
  (not a finalized saved-report freshness/regeneration policy);
- retention of the last successful custom result while a replacement runs or fails;
- a detailed Analysis tab with statistics (including rejected statements), source performance,
  group distribution, statement-level vote counts, and detailed sorting; and
- authorization, repository, route, and UI tests.

This scope does **not** establish a new history UI, a lifetime-frozen snapshot policy, or a final
manual/automatic regeneration policy. It also does not provide:

- participant creation or source attribution when a report is viewed;
- a detailed identity-bearing participant view; or
- explanatory reports.

In the existing publication mechanism, an empty configuration is a canonical alias and resolves
`conversation_analysis_publication.active_result_id` at request time without duplicate computation.
A non-empty configuration creates an immutable revision and a report-specific analysis request. Its
result may advance only `conversation_report_publication`; it cannot affect participant voting or the
canonical publication.

## Report record

A report belongs to exactly one trusted organization and conversation. Its product-facing name
identifies it in the compact list alongside visibility, readiness/revision information, and actions.
Legacy internal notes are not a second user-facing field. Legacy-note migration and blank-name policy
remain qualified by ticket 09.

Original storage baseline (not an exhaustive current schema; retained for legacy-note context):

```text
conversation_report
- id                             text primary key
- organization_id                text not null
- conversation_id                text not null
- locator                        text not null, globally unique
- visibility                     public | private, default public
- internal_note                  text nullable
- configuration                  jsonb not null, default {}
- configuration_schema_version   integer not null, default 1
- created_by_user_id             text not null
- updated_by_user_id             text not null
- deleted_by_user_id             text nullable
- created_at                     timestamp not null
- updated_at                     timestamp not null
- deleted_at                     timestamp nullable
```

Required database rules:

- `(organization_id, conversation_id)` references the organization-owned conversation.
- `locator` is globally unique, cryptographically random, URL-safe, stable, and never reused.
- Visibility is exactly `public` or `private`.
- A blank or whitespace-only internal note is normalized to `null`.
- Internal notes are plain text and at most 500 characters.
- Configuration must be a JSON object.
- Configuration schema version is at least 1.
- `deleted_at` and `deleted_by_user_id` are either both null or both populated.
- Active administration listing is indexed by organization, conversation, deletion state, and
  creation time.

The initial implementation generates the internal ID and locator on the server. The browser cannot
supply either value, trusted tenant IDs, actor IDs, configuration, or configuration schema version.
A UUIDv4 or an equivalently strong random URL-safe value is sufficient for the locator.

Configuration schema version 1 is declarative and normalized:

```json
{
	"sourceIds": ["source_123"],
	"statementWeights": [{ "statementId": "statement_456", "weight": 3 }]
}
```

Configurations may also narrow participants by their answers to special flow cards:

```json
{
	"cardAnswerFilters": [
		{ "flowCardId": "card_gender", "values": ["male"] },
		{
			"flowCardId": "card_education",
			"values": ["high-school", "university"],
			"includeOther": true
		}
	]
}
```

Input filters are distinct from per-report output eligibility: filtering by a card does not publish
its distribution. Outputs are opt-in and excluded by default, including cards added later.

Within one card any listed value matches (`includeOther` matches any non-blank "Other" text, never
the text itself); every card condition must match, and the result is intersected with the source
filter. Single- and multiple-select, rating (integer values as strings), and agreement cards are
supported; active and archived cards may be used. The server validates every card against the
trusted conversation and every value against the card's configured options, rating scale, or
agreement values. Conditions without a selected answer are dropped, values are sorted and
de-duplicated, and conditions are ordered by card ID. The Python worker applies the conditions
while building the frozen snapshot: a canonical participant matches when any merged alias stored a
matching `metadata_answer`. Audit events record only the number of conditions.

Source IDs and statement IDs are validated against the trusted organization/conversation. Weights are
finite, greater than zero, and at most 10; weight 1 and empty arrays are omitted. `{}` is the sole
canonical-alias representation. Input-configuration changes create an immutable
`conversation_report_revision` with a canonical SHA-256 hash; presentation-only edits do not request
numerical recomputation.

## Visibility and URL behavior

A report variant is available at:

```text
/o/[organizationSlug]/c/[conversationSlug]/reports/[reportLocator]
```

Visibility is independent from conversation access and lifecycle:

- **Public:** anyone possessing the random URL can view the report without signing in.
- **Private:** the caller must be signed in and currently have `report:read` for that specific
  conversation.
- Conversation `access_mode`, authentication policy, listed/unlisted state, and draft/open/closed/
  archived lifecycle do not change report-variant availability.
- A private conversation may deliberately have a public report variant.
- Draft, open, closed, and archived conversations may all have public or private report variants.
- Only report deletion disables the URL.

Public means unlisted rather than discoverable:

- variants are not linked from the participant voting page or canonical report;
- variants are not included in a public report directory; and
- responses instruct search engines not to index them.

The locator remains stable when visibility changes. Making a report private immediately makes the
same URL require authorization. Making it public again makes that same URL publicly usable, including
from previously shared links.

Unknown, deleted, and unauthorized private reports all return the same `404`. An unauthenticated
private request also returns `404`; it does not redirect to sign-in. This avoids disclosing that a
private report exists.

Variant responses initially use `Cache-Control: private, no-store` for both visibility modes so
visibility changes and deletion take effect immediately. They also send `X-Robots-Tag: noindex,
nofollow` and render equivalent robots metadata. Public rendering must not serialize the internal
note, configuration, actor IDs, deletion metadata, or participant IDs.

## Participation and report data

Opening a report variant is a read-only reporting action. It must not:

- call `resolveConversationParticipation(...)`;
- create a Better Auth anonymous user, organization membership, or conversation participant;
- read or write participant/source attribution;
- set participation cookies;
- append a participation event; or
- render a personalized `map.me` point.

Add an unpersonalized canonical-report repository path rather than passing a synthetic participant ID
to `getPublishedPublicReport(...)`. The unpersonalized report:

- begins at the canonical publication pointer for `{}` or the report publication pointer for a
  configured report;
- uses the same privacy-safe report contract and components;
- includes anonymous projected points without participant IDs;
- sets `map.me` to `null`; and
- does not alter the existing personalized canonical participant route.

If the selected publication does not exist, Analysis and report variants show the existing simple
report-preparation/empty state. The existing empty-configuration canonical alias avoids duplicate
analysis; report-purpose requests remain isolated. This mechanism does not settle saved-report
freshness or the handling of changed-but-not-rerun workspace inputs.

## Authorization

The report permission resource is simplified to two actions:

```text
report:read
report:edit
```

`report:edit` replaces the currently unused/planned `report:publish` action for this product surface.
No separate `analysis:run` permission is required. Saved report configuration and regeneration remain
part of `report:edit`.

Recommended role policy:

| Caller                        |          `report:read` | `report:edit` |
| ----------------------------- | ---------------------: | ------------: |
| Organization owner            |                    yes |           yes |
| Organization admin            |                    yes |           yes |
| Organization moderator        |                    yes |            no |
| Organization viewer           |                    yes |            no |
| Conversation-scoped moderator | that conversation only |            no |
| Conversation-scoped viewer    | that conversation only |            no |
| Participant-only member       |                     no |            no |
| Outsider                      |                     no |            no |

Users with `report:read` can:

- open the Analysis tab;
- open the Reports tab;
- list active report variants for the authorized conversation;
- read report names and list metadata;
- open reports; and
- copy report URLs.

Users with `report:edit` can additionally:

- create reports;
- edit names and per-report output selection without numerical reruns;
- change visibility; and
- delete reports.

Public URL access bypasses `report:read` only for rendering an active public report. It never grants
administration access or exposes the internal note.

Every administration repository method independently checks the exact permission. Layout flags and
hidden controls are presentation only. Conversation grants continue to satisfy only scoped
`report:read`; they never satisfy `report:edit`.

## Repository boundaries

Create a request-bound conversation-report repository within the organization administration
boundary. Routes and remote functions must not query organization Postgres directly.

Original administration operation baseline (current named-save and presentation-edit paths extend
this same repository boundary, rather than adding route-level data access):

```text
listReports                       report:read
createReport                      report:edit
setReportVisibility               report:edit
updateReportNote                  report:edit
deleteReport                      report:edit
```

Every operation receives trusted organization and conversation context and includes both IDs in every
query. Normal reads return active reports only. Mutations reject deleted reports and cannot restore
them. Locator generation, actor identity, empty configuration, and schema version are server-owned.

Visibility, note, and deletion mutations should use `expectedUpdatedAt` optimistic concurrency. A
stale mutation changes neither the report nor its event history.

The URL-facing resolver is a separate narrow read boundary. It resolves an active report from the
trusted organization, conversation, and locator, applies visibility authorization, and returns only
the fields needed to render the report. It never returns internal administration fields.

No participant conversation repository is used for report variants because report visibility is
explicitly independent from participant conversation access.

## Audit events and deletion

Durable report mutations append private permanent organization events in the same transaction as the
report write:

```text
conversation.report.created
conversation.report.visibility-updated
conversation.report.note-updated
conversation.report.deleted
```

Add `report` as an organization-event subject type. Event payloads record the state transition,
configuration schema version, and safe administrative state required for audit. They must not contain
the random locator or full report URL. Actor IDs come from the request-bound identity.

Deletion is soft and final from the product's perspective:

- the report immediately disappears from active administration lists;
- the URL returns `404`;
- no restore operation or UI exists;
- the locator remains reserved permanently; and
- the row and immutable events remain for audit and future cleanup policy.

Soft deletion removes pending report work and immediately disables rendering. Immutable revisions,
results, publications, artifacts, and events remain available for audit and later retention cleanup.

## Routes and navigation

### Canonical participant report

```text
/o/[organizationSlug]/c/[conversationSlug]/report
```

Keep this route unchanged. It continues to enforce conversation participation rules and may render a
personalized map.

### Analysis tab

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/report
```

Keep the existing URL but rename its navigation label from **Report** to **Analysis**. The page:

- requires `report:read`;
- provides input controls, an explicit Run action, and an identifiable result below the controls;
- uses the unpersonalized canonical reader for the canonical baseline and a private run reader for
  exploratory results;
- offers Save Analysis as Report between controls and result; its focused dialog receives the
  inspected run's server-resolved configuration and edits only name, visibility, and output cards;
- shows selected special-card distributions above groups, independently of card-answer input filters;
- renders analysis statistics separately from the participant-facing report;
- shows source-attributed arrivals, voters, votes, submitted statements, clustered participants,
  and the participant count in every canonical group when the caller also has `source:read`;
- shows current canonical voters separately from participants and votes included in the latest
  analysis, explaining that the published map uses that filtered snapshot;
- includes a "Without recorded source" row for unattributed and legacy missing-attribution
  participants; omits rows with neither valid votes nor published members and orders the remaining
  rows by valid vote count descending;
- renders the unpersonalized participant map, group-defining opinions, consensus, and complete
  statement-level agree/disagree/skip percentages and counts. Each statement row and each
  group/consensus card detail face has its own percentages/vote-counts switch; Analysis starts in
  counts, the public report in percentages, and the choice is local to that item (a statement's
  export starts in its current on-screen mode; see [Export options](#export-options));
- sorts statements by number, consensus in either direction, overall vote shares, or any canonical
  group's agree/disagree/skip share;
- shows the standard preparation state when no publication exists; and
- does not include report-variant management.

Analysis is an internal administrative surface rather than another presentation of the public
report. Its aggregate source data remains separately authorized and is never added to public report
contracts or report-variant responses.

### Reports tab

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports
```

The tab is visible to callers with `report:read`. It lists active report variants and exposes controls
according to `report:edit`.

Create reports from a successfully inspected Analysis run, not an inline Reports input editor.
The save dialog edits the report name, visibility (Public by default), and opt-in output-card
selection; it does not reconfigure analysis inputs. The server resolves the inspected run's input
configuration rather than accepting replacement configuration from the browser.

Each compact list row shows its name, useful visibility/readiness/revision metadata, open/copy
links, and editor-only lightweight edit/delete controls. Name, visibility, and output-selection
changes retain the stable URL and do not queue numerical analysis. Administrators may save multiple
reports; no ambassador one-report limit applies. The ambiguous history/edit-dialog referent and exact
quick source/ambassador edit scope remain unresolved, not authorization for a new history feature.
Deletion requires confirmation and states that there is no restore operation.

### Report variant

```text
/o/[organizationSlug]/c/[conversationSlug]/reports/[reportLocator]
```

Place this under a reporting route group that does not inherit voting participation behavior. The
route independently resolves organization, conversation, report, visibility, and canonical result.
It renders the existing public-report component and language behavior without participant
personalization. Empty configurations follow canonical publication; configured reports render their
last successful report publication and show preparation only before the first success.

## UI states

The Reports tab must handle:

- empty list for a read-only caller;
- empty list with an Analysis entry point for an editor;
- populated reader and editor states;
- pending create, update, and delete mutations without duplicate submission;
- successful and failed clipboard copying with an accessible manual fallback;
- stale optimistic-concurrency conflicts by reloading current state;
- mutation errors while preserving entered name and output selections; and
- confirmed final deletion.

Analysis and report-variant pages use preparation/empty states when their selected result is not
available; an exploratory result or configured report is not dependent on a canonical publication.

## Security invariants

- Organization slug resolves to a trusted organization ID before report lookup.
- Every query includes trusted organization and conversation IDs.
- Cross-organization or cross-conversation locator combinations return `404`.
- Private authorization checks current membership and conversation grants on every request.
- Soft-deleted reports are excluded in the repository, not only hidden in the UI.
- Public/private viewing creates no participant, membership, attribution, or domain event.
- Public serialization contains no internal note, configuration, actor ID, participant ID, or deletion
  metadata.
- `map.me` is always null for Analysis and report variants.
- Locator and note values are excluded from custom logs and organization-event payloads.
- Request telemetry should use the templated route ID rather than recording the raw locator path.
- Mutation actor identity and configuration are never accepted from browser input.
- Mutation/event writes are atomic.
- Unauthorized private access uses the same `404` behavior as an unknown locator.
- Visibility and lifecycle of the conversation do not silently override report visibility.

## Verification

The following are verification targets. Results of the latest verification are recorded in the
[review ledger](./reviews/2026-10-17/LEDGER.md), not here.

### Schema and repository

- Multiple reports can belong to one conversation.
- Defaults are public visibility, `{}` configuration, and schema version 1.
- Locator uniqueness and format are enforced.
- Notes accept 500 characters and reject 501.
- Blank notes normalize to null.
- Configuration must be a JSON object.
- Tenant-mismatched conversation/report references are rejected.
- Readers can list but cannot mutate.
- Owners/admins can create, edit, toggle, and delete.
- Conversation grants read only their granted conversation.
- Successful mutations emit exactly one typed permanent event; failed mutations emit none.
- Stale writes change neither report nor events.
- Deleted reports cannot be listed, opened, mutated, restored, or recreated with the same locator.

### Routes and privacy

- Public variants work anonymously for every conversation access mode and lifecycle state.
- Private variants work for every valid source of conversation-scoped `report:read`.
- Anonymous, unauthorized, missing, cross-tenant, and deleted private requests all return `404`.
- Viewing creates no participant, membership, cookie, attribution, or event.
- Admin-only fields never appear in variant page data or HTML.
- Responses include no-store and noindex controls.

### Canonical rendering

- Analysis and empty report variants resolve the latest canonical publication on every request.
- Configured variants resolve only their report-specific publication and never silently fall back to
  canonical data.
- Analysis source totals use first-touch attribution and its group columns use only participant
  projections from the same active canonical result.
- Overview, activity, source totals and platform diagnostics resolve complete participant merge
  chains. The surviving account's first touch, including a null source, takes precedence over aliases.
  Published group cardinalities remain frozen, including members without currently valid votes.
- Analysis source rows with neither valid votes nor published members are excluded; remaining rows
  include the no-source population and are ordered by valid vote count descending.
- Callers without `source:read` can use aggregate Analysis but receive no source rows.
- Under the existing empty-configuration alias mechanism, advancing the canonical pointer updates
  alias variants without modifying report rows; two such variants render equivalent canonical
  results. This is not a settled freshness policy for every saved report.
- Unpersonalized output has no participant IDs and `map.me` is null.
- The existing canonical report remains personalized and otherwise unchanged.
- Configured reports create purpose-marked jobs, artifacts, results, and isolated report
  publications; database guards reject report results from the canonical publication.

### UI

- Analysis and Reports are distinct conversation tabs with correct active states.
- Reader/editor controls match server authorization.
- Creation defaults to Public.
- Names identify reports without a redundant internal-note editor.
- Name, visibility, and output-selection edits retain URLs and queue no numerical rerun.
- Output cards are opt-in per report, independent of input answer filters; new cards stay excluded.
- Copy action uses the stable variant URL.
- Empty, preparing, pending, stale, error, and deletion states are keyboard-accessible and announced
  appropriately.

## Original implementation sequence (background)

This sequence records the original storage/route baseline, not remaining work or a replacement for
the current Analysis-save and named-list direction above.

1. Replace `report:publish` with `report:edit` in the organization permission contract and role
   bundles; preserve `report:read` for organization and conversation readers.
2. Add organization Postgres report schema, constraints, indexes, schema export, and migration.
3. Add typed report event subject/actions and event-schema migration support.
4. Implement and test the request-bound administration repository and narrow URL-facing resolver.
5. Add an unpersonalized canonical public-report assembly path without changing the personalized
   participant reader.
6. Convert the existing admin `/report` page into the Analysis view.
7. Add the Reports navigation item, list page, creation form, and edit/delete controls.
8. Add the report-variant rendering route outside the voting participation boundary.
9. Add route, authorization, privacy, repository, component, and browser tests.
10. Finalize user-facing copy through `/translate changes`, then run focused checks and the complete
    verification suite appropriate to the change.

Likely implementation files include:

```text
src/lib/server/auth-permissions.ts
src/lib/server/organization-authorization.ts
src/lib/server/db/organization/conversation-reports.schema.ts
src/lib/server/db/organization/schema.ts
src/lib/server/db/organization/events.schema.ts
src/lib/server/organization-events.ts
src/lib/server/repositories/conversation-reports.ts
src/lib/server/repositories/request-organizations.ts
src/lib/server/repositories/analysis-results.ts
src/lib/server/conversation-live.ts
src/lib/public-report/map.ts
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.svelte
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/
src/routes/(org)/o/[organizationSlug]/(reporting)/c/[conversationSlug]/reports/[reportLocator]/
```

## On-demand exploratory analysis

Organization owners and administrators can open **Explore** from the canonical Analysis page at:

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore
```

The original Explore implementation provides the following execution foundation; the current
workspace/save contract follows below:

- the same validated source-touch filters and statement weights used by saved reports;
- an immutable run that freezes the current analysis-input and vote-version cutoffs;
- one active exploratory run per conversation to bound clustering load;
- a dedicated `conversation-exploratory-analysis` Hatchet workflow plus worker reconciliation;
- `exploratory` purpose jobs, transient results, and a private run-result attachment;
- database and worker guards preventing an exploratory result from advancing canonical or saved-report
  publications;
- queued, processing, insufficient-data, failed, and ready states, with the run page polling a
  private remote function once per second while work is active and updating only the result state;
- seven-day temporary run/result retention metadata;
- a rich unpersonalized result with full group and statement breakdowns;
- aggregate comparison against the current canonical result; and
- compact controls on every completed or failed run that start from its frozen configuration, let an
  editor adjust source checkboxes, answer conditions, and statement weights (added through a
  searchable statement dialog with 2×/3×/5× weights), and immediately create and redirect to a new
  UUID-addressed run; and
- the shared **Download all** action on ready runs (see below), including the frozen run
  configuration for `report:edit` callers.

Starting runs requires `report:edit`; retained runs are visible with `report:read`. Routes are private,
no-store administrative pages and do not resolve or create conversation participants. Audit events
store only the configuration hash and counts, never selected source or statement IDs.

The original Explore path and mechanisms above are implementation background, not the current
workspace contract. The current Analysis workspace preserves configuration without auto-Run and
allows an empty filter set for the whole eligible, authorized cohort. Saving a successful analysis
is now part of the local workflow, not future convenience: the server resolves the inspected run's
input configuration. Exploratory results remain isolated from publication pointers; that isolation
does not decide the unresolved saved-report freshness/regeneration policy.

Card-answer filters select analysis inputs; report output selection independently chooses which
cohort-consistent special-card distributions readers may see. Outputs are excluded by default per
report, including newly added cards, and opting in never grants access to respondent identities.
Changing output eligibility does not change the cohort or queue numerical recomputation.

## Download all

Every surface that shows a report's charts offers **Download all** next to its other export or
language controls: the canonical participant report, saved report variants (public and private),
the admin Analysis page, and ready exploratory runs. One component,
`src/lib/components/public-report/download-report-bundle.svelte`, first opens the shared
[export options](#export-options) dialog, then renders every chart offscreen with those options and
the same components and capture path as single-statement exports, and saves a ZIP built by
`src/lib/public-report/report-bundle.ts`. Its contents, each subject to the chosen parts:

- `charts/00-opinion-map.png`, `charts/01-group-N.png` (each group's defining statements),
  `charts/02-shared-ground.png` (consensus statements), and one `charts/statement-NNN.png` per
  statement with overall and per-group bars;
- `statements.csv` and `analysis.json` (the existing aggregate exports);
- `README.txt` describing only what the page already shows (title, dates, participant, statement,
  vote, and group counts; exploratory runs add their run cutoffs); and
- `configuration.json` plus a README configuration section **only** when the page's server load
  returned configuration. Saved report pages resolve it through
  `loadSavedReportBundleConfiguration`, which requires conversation `report:edit`; exploratory runs
  return it only to `report:edit` callers. Public, read-only, and anonymous viewers never receive
  configuration in page data or the bundle.

README and configuration text stay English like the aggregate exports; button copy is localized.

## Export options

Every chart export opens one dialog built from a shared model
(`src/lib/components/export/export-options.ts`) and shared controls
(`export-options-fields.svelte`): the per-statement PNG export in the statements table and
**Download all**. The dialog shows a live preview (for the bundle, the first statement image) and
offers:

- **Language** — any language the report's language selector offers; defaults to the current
  viewing language. Platform chrome (legend, “Overall”, generated “Group A” labels, vote totals,
  chart titles, card headlines) is rendered with Paraglide's per-call `{ locale }` option, and
  statement texts use the statement translations already present in the report payload, falling
  back to the original text. No extra request is made, so the export is authorized exactly like
  the page. Organization-authored custom group labels and the conversation title have no content
  translations yet and stay as written; README and configuration text stay English.
- **Background** — light, dark (the design tokens re-scoped with `.dark`), or transparent (alpha
  PNG; text keeps the light-theme colors, so the dialog notes it reads best on light backgrounds).
- **Titles** — statement number and text, the opinion-map caption, group-card headings, and the
  shared-ground heading.
- **Legend**, and **results shown**: the Overall bar and any subset of groups. In the bundle these
  apply to every statement image.
- **Values** — percentages, or vote counts with percentages and a per-bar vote total. Single
  exports start in the statement's current on-screen mode; bundles start in percentages. Group and
  shared-ground cards always show their summary face.
- **Bundle only:** parts (charts, data — `statements.csv` and `analysis.json` — and README) and
  image quality (standard 2× or high 3×; single exports use at least 3×). `configuration.json`
  stays server-gated and is included whenever the page's load returned it.

Background, titles, legend, Overall, parts, and quality are remembered per browser in
`localStorage` (failures are ignored); language, values, and group selection always follow the
current context. Captures never include interactive controls: flip faces that are inert and the
map's overlay toggle are removed from the capture copy, and export cards render no buttons.
Each capture draws once before the kept draw because Chromium can rasterize the first draw of a
fresh snapshot before its embedded latin-ext font faces decode, dropping text.
