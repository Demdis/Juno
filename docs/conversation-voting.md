# Conversation voting flow and persistence

**Status:** Working design
**Last updated:** 2026-08-15

This document records the current decisions for Juno's server-driven participant conversation flow.
It is the handoff point for continuing the voting implementation after context compaction.

## Domain distinction

The participant sees one sequence of cards, but there are two different data domains.

### Statement voting cards

Statement cards collect `agree`, `disagree`, or `skip` votes. Their responses:

- are stored in the immutable `vote` ledger;
- receive a `conversation.voteVersion` from the conversation's vote sequencer within about a second;
- feed clustering and other post-processing; and
- are selected from eligible published statements by a replaceable selection algorithm.

The first selector may choose randomly. A later selector will use clustering results. Replacing the
selector must not change the frontend card contract, remote-function contract, or persistence flow.

Participant-submitted statements begin as `pending`. Conversations show pending statements to
participants by default, so they can be selected and voted on before review. An administrator with
conversation-update permission may enable the moderation gate in conversation settings; when enabled,
pending statements are excluded from participant voting until approved. Rejected statements are always
excluded. Changing this setting is recorded in the immutable conversation-settings event.

### Non-voting flow cards

Flow cards collect metadata or communicate with the participant. Supported/planned kinds are:

- `agreement` (Agree, Disagree, or Skip without creating a statement vote)
- `single-select`
- `multiple-select`
- `short-text`
- `long-text`
- `email`
- `rating` (configurable scale type, starting with stars 0–5)
- `consent`
- `text` (information only, acknowledged with Continue)
- `sign-in` (an optional sign-in/create-account prompt that can be skipped)
- `cluster-result` (a specific presentation of the participant's clustering result)

`cluster-result` is intentionally a concrete card kind, not a generic result or insight-card
abstraction. More result card kinds can be added later when they are needed.

Special-card questions, information/sign-in/result bodies, and consent descriptions and help text
support Markdown. Administration uses the shared WYSIWYG Markdown editor, and previews and participant
cards use the shared Markdown renderer. Titles, option labels, checkbox wording, field labels,
placeholders, and participant answers remain plain text. Cluster-result cards display their configured
title and body while retaining the localized defaults for callers without configured copy. The shared
renderer treats raw HTML as text and permits only safe Markdown elements, attributes, and URL schemes.

Flow-card responses do not increment `voteVersion` and are not votes. Input responses are stored as
metadata answers. Single-select and multiple-select cards may configure an explicit Other choice with
its own label, placeholder, and maximum text length. Other counts as one selection, and its normalized
free text is stored separately from ordinary option values. Informational `text` and `cluster-result` acknowledgements and a `sign-in` card skip create only a
generic submission record. Permanently signed-in participants are ineligible for `sign-in` cards and
bypass them without a synthetic submission.

## Position semantics

There is no placement enum. Both statements and flow cards have a nullable integer `position`:

```ts
position: number | null;
```

- `0`, `1`, `2`, and so on are exact absolute positions in the participant's card sequence.
- A statement with `position = null` belongs to the algorithm-selected statement pool.
- A flow card with `position = null` is an ending card, shown after eligible statements are exhausted.
- Multiple unpositioned ending cards are allowed. They use a deterministic fallback order such as
  `(createdAt, id)`.
- Fixed-position statement and flow cards must both be supported.
- Two active cards must not claim the same numeric position in one conversation. Because statements
  and flow cards live in different tables, the conversation setup service must validate this across
  both tables.

Examples:

```text
position 0  -> exact fixed consent card
position 1  -> selected statement when no fixed card claims position 1
position 2  -> exact fixed statement
position 3  -> selected statement
...
no eligible statements remain
            -> unpositioned flow cards in deterministic order
            -> completed
```

If a future fixed position cannot be reached because there are not enough selectable cards to fill
preceding gaps, configuration validation should report it rather than silently changing its absolute
position.

Imported Themis statements belong in the unpositioned pool. Only intentionally pinned cards, such as
the `cluster-result` cutover, should have a numeric position. If a participant already has more
statement responses than that cutover index (historical votes), the server still shows the unanswered
cluster-result after the initial target, then continues with remaining unanswered statements.
Unanswered positioned statements are a fallback when the unpositioned pool is empty so a bad import
cannot mark the conversation complete while published statements remain.

## Server card selection

The database remains authoritative. Do not persist a participant current-card pointer or permanent
completion row. Derive the next card from current cards, statements, and accepted submissions.

Conceptual selector:

```ts
async function selectNextCard(context) {
	const fixed = await findUnansweredFixedCardAtPosition(
		context.conversationId,
		context.participantId,
		context.currentIndex
	);

	if (fixed) return fixed;

	if (initialStageActive && answeredStatementCount >= progressTarget) {
		const cutover = await findUnansweredClusterResult(context);
		if (cutover) return buildFlowCard(cutover);
	}

	const clustered = await analysisResults.findNextStatement({
		conversationId: context.conversationId,
		participantId: context.participantId
	});

	if (clustered) return buildStatementCard(clustered);

	const randomFallback = stableRandomStatementSelector.selectNext(context);
	if (randomFallback) return buildStatementCard(randomFallback);

	const endingCard = await findNextUnansweredUnpositionedFlowCard(context);
	if (endingCard) return buildFlowCard(endingCard);

	return null;
}
```

Every path excludes cards already answered or acknowledged by the canonical participant. Fixed cards
are never adaptive candidates. Adaptive statements are a fresh weighted draw on every fetch, matching
Themis `random.choices`: clustered statements use persisted `polarizationMeasurement` (max−min group
agreement), and statements not yet in a publication use the default weight 0.5. Submit accepts a vote
on the statement the participant actually saw, as long as it is still unanswered and eligible; it does
not require the server to re-draw that same card.

The voting-state query does not hydrate the full conversation. One aggregate query returns statement
availability, answered counts, and initial-stage state. Indexed lookups then fetch at most the fixed
statement/flow card, one cluster-ranked or fallback statement, or one ending flow card. Statement
translations are loaded only after that statement has been selected. This keeps response data and
object allocation proportional to the one card being displayed rather than conversation size.

## Initial voting target and cluster result

A conversation can set an `initialVoteTarget`, initially expected to default to `8`. This limits the
first voting stage without presenting every published statement as required progress. For example, if
50 statements are available, the participant sees `0 / 8`, not `0 / 50`. If only 5 statements are
available, the effective target is 5 and the participant sees `0 / 5`.

The configured target counts accepted **statement responses**, not all cards in the sequence. The
server stops offering adaptive statements for this stage when the participant reaches the effective
target, calculated from the configured target and the number currently available to that participant.

Enabling this configuration during conversation creation should also create a fixed
`cluster-result` card at position `8` by default. Position and target remain separate values:
position counts all cards, while the target counts only statement responses. The conversation editor
should therefore prompt whether to update `initialVoteTarget` when the cluster-result card is moved,
and vice versa. An administrator may intentionally leave them mismatched.

After acknowledging the cluster result, the participant moves into continued voting. Progress then
expands from the initial target to all currently available statements. If additional statements are
published after the participant was previously up to date, refreshing or querying the conversation
returns an active statement again.

## Processing-result and live-state delivery

The voting page consumes an authorized SvelteKit `query.live` resource while the component is in use.
The live query yields a complete `ConversationLiveSnapshot` containing active-user state, the
personalized cluster map, and the publication's statement results. Other participants are anonymous
`{ x, y, clusterId }` points; `me` is this participant's point or `null`. Votes and participant IDs
are never sent.

A single application-wide live-update bus carries only invalidation topics and no domain payloads.
Each live query derives its topics after authorization and reloads authoritative, participant-specific
state from Postgres when one is invalidated. Accepted statement votes invalidate the conversation's
activity topic after the activity lease commits, at most once every 2 seconds per process. Activity-only
refreshes reuse the previous snapshot with a shared per-second participant count and reauthorize at
most every 30 seconds. Newly eligible statements invalidate a separate
eligibility topic. Active participants keep their current card and normal server-owned sequence;
only participants in a completed state refresh their voting state and resume when an unanswered card
is now available. A completed participant also performs this narrow refresh when the eligibility live
query first connects or reconnects, so a notification missed during a disconnect cannot strand stale
completion state. The Python worker best-effort POSTs
`/api/internal/live/published` after a successful result; the callback invalidates the publication
topic so connected live queries reload without polling. The same configurable bus can support report
and administration live queries with their own server-derived topics and payload loaders.

The bus is intentionally process-local and depends on the VPS deployment running exactly one Node web
process. Postgres remains authoritative across restarts and reconnects. Multiple web processes would
require replacing the bus transport with cross-process pub/sub while retaining the topic API.

The initial page load still hydrates `clusterResult` (assignment card), `clusterMap` (scatter), and
`clusterStatementResults` from organization Postgres. `conversation_cluster_state` remains the
assignment-card source until that reader switches fully to `conversation_analysis_publication`.

Accepted statement votes upsert a five-minute lease in `conversation_participant_activity`. A later
vote moves the same participant's expiry forward; multiple tabs do not inflate the count.

## Completion and dynamic statements

If there are currently no eligible cards, the participant is immediately considered finished even
when the conversation remains open:

```ts
{
  status: 'completed',
  reason: 'answered-all'
}
```

Completion is a current server result, not a permanent participant state. If another participant
submits a statement and it later becomes published, a subsequent query can return an active state
again. The available statement total is therefore a snapshot and may increase or decrease.

## Remote-function boundary

The intended SvelteKit remote API has one query and one generic command:

```ts
getConversationVotingState = query(...);
submitConversationCard = command(...);
```

The query gets or resumes the canonical current state. The command accepts an opaque
`cardInstanceId`, a client-generated idempotent `submissionId`, and a discriminated answer. It
validates and persists the response, then returns the complete canonical next state.

Do not accept client-supplied participant IDs, organization IDs, progress, card configuration, or a
next-card choice. Organization and conversation slugs are locators, not authorization evidence.
Participant identity is resolved from the authenticated or anonymous cookie session.

Expected recoverable outcomes include stale, removed, and already-answered cards. They return the
canonical current state plus a notice suitable for a toast. Spam/rate protection returns an
`interrupted` state rendered as a blocking dialog. Replays must not consume rate-limit quota.

## Rapid-voting abuse protection

The initial server-enforced rule treats five statement responses (`agree`, `disagree`, or `skip`)
within a rolling five-second window as rapid voting. The fifth response is accepted into the immutable
ledger first, then the five votes in that window are invalidated together and the participant is
blocked for 10 seconds. During that persisted cooldown, both page loads and submissions return a
`spam-protection` interruption with `retryAt`; this is not merely a client-side timer.

`vote_abuse_incident` records the participant, conversation, detection time, and `blocked_until`.
`vote_invalidation` remains the single exclusion mechanism for immutable votes and supports two
reason-specific shapes:

- `account_merge` references the participant merge and surviving vote;
- `rapid_voting` references the abuse incident and has no surviving vote.

One rapid-voting incident therefore owns five invalidation rows. Invalidated votes remain part of the
participant's traversed history, so after cooldown the flow continues with the next card rather than
asking for those statements again. Clustering and result aggregation must exclude every vote with a
matching invalidation row. Detection only considers currently valid votes, and an idempotent replay
cannot create another incident.

The production route now exposes both remote functions. Every operation re-resolves the trusted
organization and conversation, enforces the conversation access mode, resolves an authenticated or
anonymous organization-scoped participant, and validates the submitted card against the canonical
current state. Input flow-card metadata answers are validated and persisted with their generic submission receipt.

## Client state ownership

Implemented client orchestration lives under `src/lib/components/voting/`:

- `conversation-card-renderer.svelte`
- `conversation-voting-shell.svelte`
- `conversation-completed-state.svelte`
- `conversation-interruption-dialog.svelte`

Shared contracts and Zod schemas live under `src/lib/conversation-voting/`.

The shell owns only transient pending and error state. Individual card components own their draft
input and client validation. The call site owns the remote query/command integration. The shell does
not optimistically choose the next card. It waits for the server result and replaces the complete
state. Keyed Svelte transitions retain the outgoing card during animation without putting previous
cards in the server contract.

A deterministic component fixture is available as the `conversation-flow` playground scenario. The
production-shaped flow is available at `/o/[organizationSlug]/c/[conversationSlug]`; its page load
and remote functions use the participant conversation repository. The seeded example is
`/o/demo/c/media-and-democracy`. The older `/__dev/conversation` preview remains available for
component-oriented development.

## Database model

The current organization database baseline includes `initial_vote_target`, nullable statement positions,
`conversation_flow_card`, and `conversation_card_submission`. Statements remain the source of
voting-card content; a second scheduling wrapper is not required.

Implemented conversation configuration:

```text
initial_vote_target       nullable non-negative integer, default 8 when staged voting is enabled
butterfly_enabled         boolean, default true; when false the voting page omits the mascot
```

### Display numbers

Statements and flow cards each carry an immutable `number` (`#1`, `#2`, ...) that identifies them to
administrators and in reports. The two sequences are independent per conversation, so statement `#3`
and flow card `#3` can coexist. A `BEFORE INSERT` trigger assigns the next number from
`conversation_number_sequence` (one row per conversation and subject type, locked by an upsert so
concurrent inserts cannot collide). Numbers are never reused: rejected, archived, or deleted rows leave
gaps, and an update that changes `number` is rejected. Inserts that supply an explicit number (for
example, imports) advance the sequence past it. Existing rows were backfilled by `(created_at, id)`.
Participant voting cards do not show the number; admin statement, moderation, flow-card, answer, and
report views and the public report statement table do.

`statement.position` is nullable and uses the semantics above. Statement source, author, submitted,
and published metadata remain planned for participant-submitted statements.

### `conversation_flow_card`

```text
id
organization_id
conversation_id
kind
status                    draft | active | archived
position                  nullable non-negative integer
config_json               kind-specific configuration
created_at
updated_at
```

Ordinary edits update the same card ID and append `conversation.flow-card.updated` with before/after
snapshots. After a card has metadata answers, presentation fields stay editable (question text,
labels, placeholders, help text, information-card copy, and placement). The answer contract is
locked: option values and labels, configured Other-choice fields, requiredness, length and selection
limits, and consent wording.
Informational `text`, `sign-in`, and `cluster-result` cards have no metadata answers, so their copy
stays fully editable. To change a locked contract, archive the card and create a new one. Existing answers stay
on the archived card.

### `conversation_card_submission`

This is the generic accepted-submission/idempotency record across both domains:

```text
id                        client submissionId
organization_id
conversation_id
participant_id
subject_type              statement | flow-card
subject_id                statement or flow-card ID
answer_fingerprint        hash of normalized answer, never raw sensitive data
submitted_at
```

Required uniqueness:

```text
(organization_id, conversation_id, id)
(organization_id, conversation_id, participant_id, subject_type, subject_id)
```

The service validates the polymorphic subject reference. The timestamp index supports initial
spam/rate checks across all card kinds. A repeated ID with the same fingerprint is a replay; reuse
with different content is an idempotency conflict.

### `metadata_answer`

```text
id
organization_id
conversation_id
participant_id
flow_card_id
submission_id
kind
answer_json               discriminated answer, including submitted email values
answered_at
```

The server validates answer kind, requiredness, enabled option membership, duplicate and maximum
selections, trimmed text length, email format, and consent against the exact current flow-card
configuration before writing either record. The generic submission receipt and metadata answer are
written in one transaction. PostgreSQL additionally enforces kind, tenancy, foreign keys, per-participant
card uniqueness, per-submission uniqueness, and valid JSON.

Submitted email values are stored directly in the email answer JSON, like the other participant
metadata answers. Access, retention, and deletion policy for participant metadata must be defined
before production collection is enabled.

### Existing `vote`

Keep the immutable vote table and its participant/statement uniqueness, idempotency key, vote version,
and generalized invalidation records. A single SQL statement creates the generic
submission receipt and inserts the vote with a null `vote_version`, touching no conversation-wide row,
so concurrent voters never queue behind each other. The vote sequencer
(`src/lib/server/vote-sequencer.ts`) runs about once per second per conversation after accepted
votes, and a 10-second sweep covers crashes and redeploys. In one locked transaction it numbers the
committed unnumbered votes consecutively, advances `conversation.voteVersion` and
`analysisInputVersion` by that count, and upserts the analysis request once. It locks the
conversation row `FOR NO KEY UPDATE`, which serializes it with the other counter writers but does not
conflict with the key-share lock vote inserts take through their foreign keys. The vote idempotency
key is the submission ID. Account-merge and rapid-voting invalidations retain the original ledger
rows while excluding them from clustering and result aggregation.

## Persistence matrix

| Card kind          | Generic submission | Domain record     | Increment vote version |
| ------------------ | ------------------ | ----------------- | ---------------------- |
| Statement          | Yes                | `vote`            | Yes                    |
| Agreement          | Yes                | `metadata_answer` | No                     |
| Select             | Yes                | `metadata_answer` | No                     |
| Text input         | Yes                | `metadata_answer` | No                     |
| Email              | Yes                | `metadata_answer` | No                     |
| Consent            | Yes                | `metadata_answer` | No                     |
| Information `text` | Yes                | None              | No                     |
| Sign-in skip       | Yes                | None              | No                     |
| Signed-in bypass   | No                 | None              | No                     |
| Cluster result     | Yes                | None              | No                     |

## Progress

Do not persist progress. Calculate it from current eligible published statements and accepted
submissions/votes. Voting progress should describe statement voting rather than metadata cards:

```ts
voting: {
	completed: number;
	target: number; // effective UI target, capped by what is currently available
	available: number;
}
```

For 50 eligible statements and a configured initial target of 8, `target` is 8. If only 5 are
available, `target` is 5. The UI denominator is `target`, while `available` records the current server
snapshot.

The client contract uses `{ completed, target, available, visible? }`. Progress is visible only while
the participant is in the initial stage before a configured cutover card. It is hidden after that
card is acknowledged, and conversations without a cutover never show it. The informational `text` and specific
`cluster-result` cards are implemented in the contracts, schemas, renderer, components, and component
playground. Every conversation state also carries a `clusterResult` snapshot with an explicit
`unavailable`, `processing`, `ready`, or `failed` status. A ready snapshot exposes only the
participant's frontend-safe cluster assignment and its source vote version—not raw participant data.

The scatter map is `ClusterMap` (`src/lib/components/voting/cluster-map.svelte`), shown on the voting
page and updated from the authorized conversation live-query snapshot. Consensus and group-defining
statements render below it as `ClusterStatementResults`. Every statement carousel ends with a
`ClusterReportCard` that opens the public report route at `/o/{org}/c/{conversation}/report`; the
route is currently a localized placeholder and is unavailable for private conversations. Inspect
isolated states at
`/__dev/components?scenario=cluster-map` and
`/__dev/components?scenario=cluster-statement-results`. The map renderer needs only:

```ts
{
  clusters: { id, label, centerX, centerY }[];
  points: { x, y, clusterId }[]; // other participants; no ids
  me?: { x, y, clusterId } | null;
}
```

That is the published `cluster_result_cluster` / `cluster_result_participant` projection, minus
other people's participant ids. Do not send votes, PCA matrices, or full result documents to the
browser.

## Language selection

Statement translations are stored separately from their original statement using canonical BCP 47
language tags. The server chooses the initial displayed language in this order:

1. an explicit signed-in user preference from `user_preference.preferred_language`;
2. an explicit anonymous preference from the HTTP-only `juno_language` cookie;
3. the browser's ordered, quality-weighted `Accept-Language` values; and
4. the conversation's default language.

Matching first tries the complete language tag and then its base language, so `es-MX` can match an
available `es` translation. An explicit choice is never overwritten by later browser inference. The
language menu writes the anonymous cookie immediately and also upserts the preference for a
permanent signed-in user. We store canonical BCP 47 tags rather than only two-letter ISO 639 codes
because tags can preserve necessary script and region distinctions such as `zh-Hant` or `pt-BR`.
The application does not infer language from IP address or geography.

The participant route exposes only the conversation's configured languages. Single-language
conversations hide the language selector. The selected configured language also chooses the localized
voting header and footer, with each missing field falling back independently to the conversation's
default-language content. The internal administration description is never included in participant
page data or rendered in the voting experience.

Each statement keeps its submitted body unchanged and records an `original_language`. A new
participant statement is stored immediately with the conversation's default language and no
translations, so submission never waits for an external provider. A background task
(`translateMissingStatementLanguages`) then detects the actual source language, corrects
`original_language` when it differs, and stores a machine translation for every other configured
conversation language. Statements created by administrators keep the language the administrator
chose and are translated the same way. Each stored translation appends a system
`statement.translation.saved` event; no translation row duplicates the original, and existing
translations (including manual ones) are never overwritten.

Machine translation uses Azure AI Translator (Text Translation v3, `text-translation-azure.ts`), a
dedicated translation service rather than a generative model, when `AZURE_TRANSLATOR_KEY` and
`AZURE_TRANSLATOR_REGION` are configured; `AZURE_TRANSLATOR_ENDPOINT` optionally overrides the
global endpoint. Participant text is sent to Microsoft for this. Translation is best effort: a provider failure or
timeout is recorded on the request log and leaves the original statement in place, and
administrators can still add or edit translations on the statement page. Local development without
a key, or with development routes enabled, uses a deterministic provider that reports the fallback as
the detected language and returns the submitted text unchanged for every target language. With no
provider configured, the original statement is still stored and displayed, with no translation rows.

The organization migration owner must add `conversation.additional_languages` with an empty JSON
array default and `statement.original_language`, backfilling existing statements from their parent
conversation's `default_language`. Application code intentionally does not generate or own that
migration in this change.

`Accept-Language` and `navigator.languages` generally express the same browser preference list, but
browsers may reduce that list for privacy. It is therefore only a first-visit hint and the visible
language menu remains authoritative. This follows
[MDN's Accept-Language guidance](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language),
[MDN's Navigator.languages guidance](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/languages),
and [W3C guidance on language negotiation](https://www.w3.org/International/questions/qa-when-lang-neg.en).

## Logging

Remote operations should enrich the existing request-wide evlog event with safe fields such as
conversation ID, subject/card kind, disposition, next-card kind, and vote version. Never log raw
answers, text responses, email addresses, consent content, cookies, or request bodies.

## Account linking after a sign-in card

Sign-in and registration links preserve a validated local return path through email verification and
return to the conversation. After authentication, the server automatically links anonymous activity
to the permanent account without a review screen. Existing account data wins duplicate votes,
flow-card answers, and first-touch attribution; anonymous data fills missing values and superseded
records remain auditable. Old statement authorship snapshots are not rewritten, while future
statements use the account participant. The operation is organization-scoped, durable, idempotent,
and advances analysis inputs only where effective clustering data changes.

## Next implementation steps

1. Connect the clustering processor to the internal clustering-state and participant-assignment
   write methods.
2. Implement the configurable sign-in card and automatic participant linking described above.
3. Define participant metadata access, retention, and deletion operations before production
   collection.
