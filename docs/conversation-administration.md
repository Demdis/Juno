# Organization conversation administration

**Status:** Working product specification
**Last updated:** 2026-08-15
**Design reference:** Paper file `Juno / Themis 3.0 — Screen map v0.1`, page
`Juno org conversations v0.1`

This document records the agreed organization-administration shape for conversations. It defines
product boundaries and server invariants before implementation. Participant card sequencing and vote
persistence are specified separately in [conversation-voting.md](./conversation-voting.md).

## Scope

The current design slice covers organization administrators managing:

- conversation creation and lifecycle;
- general configuration and languages;
- access policy and allowlists;
- publishing and source distribution;
- imported external-participant linkage;
- statement inventory and moderation; and
- durable moderation history.

Participant voting, participant-facing moderation history, reports, and advanced analysis receive
separate design passes. Iframe rendering is specified in
[conversation-iframe-voting.md](./conversation-iframe-voting.md). Canonical analysis views and managed report variants are
specified in [conversation-reports.md](./conversation-reports.md); explanatory reports remain
separate future work. Future routes represented in navigation are not implementation-ready merely
because they appear in Paper.

## Boundaries

Juno must preserve three separate authorization and repository boundaries:

- Platform administrators manage Juno globally under `/admin`.
- Organization administrators manage one resolved organization under
  `/o/[organizationSlug]/admin`.
- Participants enter conversations under `/o/[organizationSlug]/c/[conversationSlug]`.

Every organization-owned record contains `organization_id`. The organization ID is resolved from the
URL slug on the server and is never accepted from form data. Organization-admin layouts provide
navigation context, but every load, action, endpoint, remote function, and repository mutation
independently checks organization membership and permissions.

## Routes

```text
/o/[organizationSlug]/admin/conversations
/o/[organizationSlug]/admin/conversations/new
/o/[organizationSlug]/admin/conversations/[conversationSlug]
/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements
/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]
/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings
/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/access
/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution
/o/[organizationSlug]/admin/conversations/[conversationSlug]/participants
/o/[organizationSlug]/admin/conversations/[conversationSlug]/report
```

The slug is generated automatically and is not a user-facing creation field. Product URLs may use a
different opaque locator later without changing the administration concepts in this specification.

## Conversation inventory

The conversation list provides:

- search by name;
- filters for draft, open, closed, and archived conversations;
- configured languages;
- statement and pending-moderation counts;
- accepted vote count;
- last-updated time; and
- an action to create a conversation.

## Creation and general configuration

Creation produces the smallest valid draft. The initial form contains:

- name;
- an optional cover photo shown at the top of the voting page;
- description; and
- one or more conversation languages selected from the platform-owned language catalog.

Language codes are never free text. A single selection creates a single-language conversation and
no translation targets. Multiple selections enable statement translation between the selected
languages. Internally, the first selected supported language is retained in
`conversation.default_language` as a deterministic detection and display fallback, while the rest
are stored in `conversation.additional_languages`; this storage distinction is not presented as
“primary” versus “additional” product configuration. Settings preserve the existing fallback while
it remains selected. New participant statements use the complete selected set as translation
targets. The generated URL identifier remains an implementation detail.

The General settings page edits:

- name;
- an optional cover photo shown at the top of the voting page;
- an internal description visible only to organization administrators;
- one or more predefined conversation languages;
- an optional Markdown voting header per configured language;
- an optional Markdown voting footer per configured language;
- an optional Markdown public-report header per configured language; and
- whether participants can submit statements, on by default; and
- whether the voting-page butterfly mascot is shown, on by default.

Voting headers render above the participant voting experience and voting footers render below it.
The public-report header renders between the report title and its discussion statistics. These fields
are stored as localized conversation surface content so voting and reporting remain independent. A
single-language conversation edits its only content version directly. A multilingual conversation
exposes an explicit content-language selector. Missing content
falls back field-by-field to the conversation's default language; if the default is also empty,
nothing renders. Language-neutral operational fields and the internal description do not need
translations. Statement translations and participant language selection follow
[conversation-voting.md](./conversation-voting.md).

## Lifecycle

The active administration states support these transitions:

```text
draft → open
draft → closed
open → draft
open → closed
closed → open
```

Returning an open conversation to draft immediately hides it from participant access while retaining
its configuration and history. Closing a draft allows administrators to record that it will not open
without first exposing it to participants. Reopening a closed conversation resumes participation.
Archived remains terminal and is outside the initial lifecycle controls.

Every transition requires `conversation:publish`, uses the current status and `updated_at` as an
optimistic concurrency guard, and appends a permanent typed organization event in the same atomic D1
batch as the status update. A stale or invalid transition changes neither the conversation nor its
event history. Readiness validation will be added separately; the initial staging lifecycle controls
do not block opening on content or access-policy completeness.

Conversations are not deleted through the normal administration UI. Closing and archiving preserve
votes, statements, moderation history, sources, external-participant links, and analysis inputs.

## Overview

The conversation overview leads with the two common destinations: **Open voting** (with an
adjacent copy-link action) and the **Public report**. A **Distribution link** trigger opens the
source/channel link builder in a dialog, and **View all opinions** opens the statement inventory.
Below them, in deliberate secondary order, it shows:

- lifecycle state and open/close/return-to-draft actions with their confirmations;
- compact statement, pending-review, participant, and vote counters and the activity chart;
- inline moderation of the next pending statement (one at a time, without a duplicate full list);
- a compact editable-configuration summary; and
- source activity.

Inline moderation exposes `Confirm`, `Skip`, and `Deny`:

- Confirm publishes the pending statement.
- Skip makes no state change and advances the administrator's queue view.
- Deny expands a required moderation-comment field in place.

## Special cards

**Special cards** is the canonical card inventory. Selecting a card opens its detail: the
whole-conversation response summary and breakdown, the per-participant answer table (requires
participant-data read), and edit/remove actions for users who may edit the flow. There is no
separate Answers tab; its former URLs authorize and redirect to the matching card pages. Removing a
card archives it and keeps its responses, which remain visible on the archived card's detail.
Filtered results for an analyzed cohort belong to Analysis/Reports, not to this canonical view.

## Statement moderation

Product-facing statement states are:

```text
pending → published
pending → denied
published → denied
```

The existing storage enum must be aligned with these product terms before implementation. A denial
preserves the statement and existing votes but removes the statement from normal participant voting.

The statement inventory can filter pending, published, and denied statements. The inventory and
statement detail expose the same moderation controls as the overview queue for users with
`statement:moderate` (organization moderators and above, or a conversation moderator grant):
confirm or deny a pending statement, and deny a published one with a required reason. All three
entry points call the same repository transition, so status and history agree. Statement text is
never edited by moderation. Adding a statement stays on the create page after success so administrators can paste the next seed immediately (Shift+Enter). The form shows one field per conversation language and requires at least one; English is the original language when that field is filled, otherwise the first filled conversation language. Other filled languages are stored as translations. Statement detail shows:

- submitted wording and its original language;
- every configured translation, including missing translations;
- source and author context when available;
- the current moderation state; and
- the initial denial reason.

The translation section is hidden entirely when the conversation has no translation target (for
example, an English-only conversation whose statement is English). Users with `statement:moderate`
permission can create, correct, or delete translations from statement detail when targets exist. This includes the built-in moderator, admin, and owner roles. Translation mutations are
scoped to the trusted organization, conversation, and statement, may target only configured
conversation languages other than the statement's original language, and append permanent private
organization events containing the before/after translation text. Read-only viewers can inspect
saved translations but cannot mutate them.

The first denial reason is required. It records the moderator and timestamp and is not silently
editable. Juno does not currently provide an internal discussion or comment thread on statements.

Every durable domain action also appends a typed `organization_event` in the organization database.
The event stores its actor type and ID, conversation, subject, timestamp, visibility, retention
class, event type, and a relevant state snapshot. Statement submission and moderation, conversation
creation and settings changes, and flow-card creation already use the same shared event builder in
their repository mutation batches. Event rows are append-only at the database level: update and
delete triggers reject mutation. This history is the durable source for later public accountability
views even when the current statement is reworded, re-moderated, or archived by future actions.
Operational diagnostics such as failed login attempts remain in evlog rather than this domain table.

Normal administration must use state transitions and soft deletion rather than hard deletion.
Statements already support an archived state, and audit-event foreign keys restrict deletion of
moderated statements. Any future rewrite, unmoderation, or archival mutation must add its own typed
event action and preserve the prior and resulting state in the event payload.

A future non-admin conversation subpage may let a submitting participant see the moderation outcome,
selected reasoning, and an appeal path. That participant experience remains deferred.

## Access and allowlists

Access configuration is separate from distribution. It supports:

- public listed;
- public unlisted;
- private;
- optional or required account authentication, subject to access mode;
- optional access for organization members;
- explicit account-email allowlist rules; and
- verified email-domain allowlist rules.

The production readiness policy will require a private conversation to have at least one effective
access rule before opening. The initial staging lifecycle controls do not yet enforce that readiness
rule. Every participant request still independently evaluates the conversation state, access mode,
authentication requirement, organization membership, and allowlist rules.

An iframe allowed-origin list is not a participant allowlist. It controls which websites may embed a
conversation and belongs to iframe publishing configuration.

## Distribution and sources

Distribution controls where and how a conversation is published; it does not grant participant
access.

Every conversation has a canonical URL. Sources are reusable organization-owned records rather than
conversation-owned links. Each source has a name, stable organization-unique slug, enabled or
disabled status, one optional note, free-form tags, and creation/update timestamps. Media,
ambassadors, and other referrers all use this model; an ambassador source is an ordinary source with
the `ambassador` tag.

A conversation link may contain a source slug and an optional arbitrary channel string. Channels are
not records or a fixed taxonomy. Instagram, Facebook, email, and QR code may be offered as input
suggestions only. Entering without a source or channel is valid. Source and channel values are
attribution only and never grant access.

Participant sharing is separate provenance, not a new source and not permission to rewrite one. A
share link records that the recipient arrived through sharing and which participant created the link.
For a newly participating recipient, the link also carries forward the sharer's source attribution.
For an existing participant, following a share link records the sharing entry but does not replace
that participant's first-touch source. The share-link creation and participant-facing sharing flow
requires a separate design pass.

### Minimal source model

```text
organization_source
- id
- organization_id
- name
- slug                    stable after creation
- status                  active | disabled
- note nullable
- created_at
- updated_at

organization_source_tag
- organization_id
- source_id
- tag                     free-form exact value

conversation_participant_attribution
- organization_id
- conversation_id
- participant_id
- source_id nullable
- channel nullable
- first_entered_at
```

A source URL may use a form such as:

```text
/o/demdis/c/digital-participation?source=[slug]&channel=[arbitraryText]
```

The server resolves the source within the trusted organization. The initial policy is first-touch
attribution per participant per conversation: the first valid source and channel are retained, while
later links do not rewrite them. Missing, unknown, or disabled sources are ignored and participation
continues without source attribution.

Accepted votes, card submissions, and participant-created statements snapshot the effective nullable
source and channel so historical analysis remains reproducible after participant merges or later
configuration changes. Raw source parameters are never trusted as IDs and cross-organization sources
cannot be recorded.

A predefined external-participant link may optionally carry a configured `source_id`; participant
pairing and source attribution remain independent. One identifies the imported participant record,
while the other records where participation originated.

The initial organization source-management screen provides list/search/filter, manual creation,
note and tag editing, and enable/disable controls. Conversation links are built from the conversation
administration context, not from source management. Source analytics, channel performance, and
direct/no-source totals are deferred.

Iframe voting must work together with the same conversation, access, source, and external-participant
mechanisms whenever iframe publishing is enabled. It uses a dedicated participant subpage and
configuration while preserving the canonical participant repository boundary. Detailed rendering,
allowed-origin, identity-transport, messaging, and validation behavior is specified in
[conversation-iframe-voting.md](./conversation-iframe-voting.md).

### Ambassador scoreboard

Owners and admins (`ambassadorAssignment: ['manage']`) can publish a public scoreboard for one
conversation from its Ambassadors tab. The setup stores a title and Markdown description per
conversation content language, and how many top-ranked ambassadors are highlighted as rewarded
(0–100). Each text field falls back to the default language independently; an empty title falls back
to the conversation title. The first save creates the page, later saves update it, and each save
appends an `ambassador.scoreboard.created` or `ambassador.scoreboard.updated` event.

The page lives at `/o/{organization}/c/{conversation}/scoreboard` and returns 404 until it is created
or when the conversation is private, draft, or archived. It ranks **active** ambassador assignments
by valid votes whose statement submission carries the ambassador's source, the same count as the
ambassador overview. Revoked ambassadors leave the board; their historical attribution is unchanged.
The page publicly shows each ambassador's source name, which defaults to their account name, and
their vote count; nothing else about them is exposed.

The scoreboard settings live in `conversation_ambassador_scoreboard`, one row per conversation with
its own ID, so a later scoreboard that combines several conversations can reference conversations
through a separate table without changing this one.

## Imported external participants

### Purpose

An organization may import CSV or XLSX data and generate predefined links while keeping the
conversation public. Opening such a link associates an otherwise anonymous participant with one
imported external record for cross-conversation analysis.

This is pseudonymous participant linkage, not account authentication and not private access.
Participants entering the public canonical URL without a predefined link remain valid but have no
external-record association.

The uploaded file is parsed and discarded. Juno retains only the required external ID, selected
metadata, and generated-link state.

### Minimal data model

```text
external_participant
- id
- organization_id
- external_id
- metadata_json
- participant_id nullable
- paired_at nullable
- created_at
- updated_at

conversation_participant_link
- id
- organization_id
- conversation_id
- external_participant_id
- source_id nullable
- token_hash
- status
- opened_at nullable
- created_at
```

`external_participant.participant_id` is the durable pairing. A separate pairing table is unnecessary
until pairing history, corrections, or multiple simultaneous pairings become a requirement.

Required uniqueness includes:

```text
(organization_id, external_id)
(organization_id, conversation_id, external_participant_id)
token_hash
```

The external ID may need a namespace if one organization later imports identifiers from multiple
systems that can collide.

### Link and pairing flow

A predefined link is conversation-specific and contains a random opaque token, for example:

```text
/o/demdis/c/digital-participation/join/[opaqueToken]
```

The raw token is never derived from the external ID and is stored only as a hash.

When opened, the server:

1. Resolves the link and conversation within the trusted organization.
2. Verifies that the link is active and belongs to that conversation.
3. Creates or reuses the current Better Auth anonymous session, or uses the current permanent
   authenticated session.
4. Resolves or lazily creates that identity's organization participant.
5. Atomically pairs an unpaired external record with that participant.
6. Marks the conversation link as opened.
7. Redirects to the canonical conversation URL so the token leaves the address bar.

An existing anonymous session reuses its participant. A signed-in account uses its organization
participant. A previously paired record proceeds only when it resolves to the same canonical
participant; Juno never silently overwrites or merges a conflicting pairing.

Possession of an unclaimed personal link is permission to claim that imported record. The initial
policy is first successful claim wins. Organization administrators may correct a mistaken claim by
an explicit audited reset and link regeneration flow. Resetting never silently deletes participation
history or attaches it to another participant; the exact correction operation must present its data
impact before confirmation.

The pairing is organization-scoped and lasts across conversations. A new
`conversation_participant_link` for the same `external_participant` resolves the existing paired
participant. It never links identities across organizations.

If an anonymously paired participant later signs in, the normal participant merge operation must
move the pairing to the canonical participant alongside votes and other participation history.

### Import administration

The special setup requires screens for:

1. uploading CSV or XLSX;
2. choosing the external-ID column and metadata columns;
3. validating duplicate or invalid rows;
4. confirming retained fields before discarding the original file;
5. generating conversation-specific links; and
6. viewing claimed, unclaimed, disabled, and conflicting records.

Repeated imports upsert records by organization and external ID. They may update retained metadata
and generate missing conversation links, but they preserve any existing participant pairing. The
organization administrator can view retained metadata and pairing/link status. Deletion and
retention rules require an explicit data-lifecycle design because imported records may already be
referenced by participation and analysis.

Raw imported metadata and personal links are organization-administration data and must never appear
in public responses, browser logs, request logs, or participant-facing analytics.

## Repository boundaries

Later implementation should use dedicated tenant-scoped repositories rather than extending the
platform-admin repository:

```text
organization conversation administration repository
organization statement moderation repository
organization distribution/source repository
organization external-participant repository
participant conversation repository
```

Repositories receive trusted organization context from server guards and include organization IDs in
all reads, writes, uniqueness constraints, and foreign keys.

## Validation requirements

- An organization administrator cannot read or mutate another organization's conversations.
- Participant and platform-admin shells do not expose organization-admin actions implicitly.
- Opening, closing, returning to draft, archiving, and moderation actions enforce permissions
  server-side.
- Denial fails without a non-empty moderation comment.
- Skip does not mutate statement state.
- Source links never bypass access policy.
- Direct participation works without a source.
- Imported files are discarded after confirmed parsing and selected-field persistence.
- Raw link tokens and external IDs do not appear in logs.
- Pairing is atomic under concurrent claims.
- A claimed external record cannot be silently reassigned.
- Re-importing an external record preserves its participant pairing.
- Pairing resets and regenerated personal links are explicitly confirmed and audited.
- Later source and share links do not rewrite an existing participant's first-touch source.
- Disabled source slugs are ignored; disabled share and personal links fail explicitly.
- The same external record can resolve the same participant across conversations in one organization.
- No external-participant pairing crosses organization boundaries.
- A personal-link redirect removes the token from the visible canonical URL.

## Open decisions

- The detailed data-impact and UX of audited external-participant pairing correction.
- Whether external IDs need namespaces in the first implementation.
- The participant-facing creation, revocation, and analytics flow for share links.
- Imported-record retention and deletion after participation exists.
- Which moderation comments eventually become participant-visible.
- Final product decisions still open in
  [conversation-iframe-voting.md](./conversation-iframe-voting.md), including first-release
  continuity and identifying-card policy.
- Final report publishing and automatic-result thresholds.
