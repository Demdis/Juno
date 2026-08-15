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
- increment `conversation.voteVersion`;
- feed clustering and other post-processing; and
- are selected from eligible published statements by a replaceable selection algorithm.

The first selector may choose randomly. A later selector will use clustering results. Replacing the
selector must not change the frontend card contract, remote-function contract, or persistence flow.

### Non-voting flow cards

Flow cards collect metadata or communicate with the participant. Supported/planned kinds are:

- `single-select`
- `multiple-select`
- `short-text`
- `long-text`
- `email`
- `consent`
- `text` (information only, acknowledged with Continue)
- `cluster-result` (a specific presentation of the participant's clustering result)

`cluster-result` is intentionally a concrete card kind, not a generic result or insight-card
abstraction. More result card kinds can be added later when they are needed.

Flow-card responses do not increment `voteVersion` and are not votes. Input responses are stored as
metadata answers. Informational `text` and `cluster-result` acknowledgements create only a generic
submission record.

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

	const statement = await statementSelector.selectNext({
		conversationId: context.conversationId,
		participantId: context.participantId,
		excludeAnswered: true,
		fixedPosition: null
	});

	if (statement) return buildStatementCard(statement);

	const endingCard = await findNextUnansweredUnpositionedFlowCard(context);
	if (endingCard) return buildFlowCard(endingCard);

	return null;
}
```

Every path excludes cards already answered or acknowledged by the canonical participant. Fixed cards
are not candidates for the adaptive statement selector.

The selection strategy should sit behind an interface similar to:

```ts
interface StatementSelector {
	selectNext(context: StatementSelectionContext): Promise<Statement | null>;
}
```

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

A separately deployed `ConversationLiveCoordinator` Durable Object is keyed by the trusted
organization and conversation IDs. It exposes a current snapshot containing:

```ts
{
	revision: number;
	asOf: string;
	clusterResult: ParticipantClusterResult | null;
	activeParticipantCount: number;
}
```

The initial conversation query will read this snapshot. The browser will subsequently use a proxied,
authorized WebSocket to receive complete replacement snapshots. The Durable Object uses Cloudflare's
WebSocket hibernation API so idle browser connections do not keep it active. The web application must
resolve and authorize the conversation before deriving the object name; raw client IDs must never be
forwarded directly to the namespace binding.

The sidecar currently starts with `clusterResult: null` and produces a fresh random
active-participant count for each snapshot request or WebSocket connection. Each projection advances
the snapshot revision and is broadcast to existing subscribers. This is explicitly temporary until
the clustering publication and participant-presence read models exist; those projections may later
come from a public read-only database. A WebSocket subscription does not itself count as participant
presence. Production presence should use canonical participant leases or another deduplicated read
model so multiple tabs do not inflate the number.

A published result carries its source `voteVersion`; the coordinator rejects a ready result that is
not newer than the currently published ready result. Each accepted change increments the snapshot
revision and is broadcast to subscribers. Browser and server call sites must still validate snapshots
and ignore stale revisions.

The result state distinguishes unavailable, processing, ready, and failed. The live transport allows
literal `null` before any result exists; the conversation query maps that value to the client-facing
`unavailable` state where necessary.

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
Participant identity will be resolved from the authenticated/anonymous cookie session when that
server work is implemented.

Expected recoverable outcomes include stale, removed, and already-answered cards. They return the
canonical current state plus a notice suitable for a toast. Spam/rate protection returns an
`interrupted` state rendered as a blocking dialog. Replays must not consume rate-limit quota.

The production route now exposes both remote functions. Every operation re-resolves the trusted
organization and conversation, enforces the conversation access mode, resolves an authenticated or
anonymous organization-scoped participant, and validates the submitted card against the canonical
current state. Metadata-answer persistence remains future work for input flow cards.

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

The current organization D1 baseline includes `initial_vote_target`, nullable statement positions,
`conversation_flow_card`, and `conversation_card_submission`. Statements remain the source of
voting-card content; a second scheduling wrapper is not required.

Implemented conversation configuration:

```text
initial_vote_target       nullable non-negative integer, default 8 when staged voting is enabled
```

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
config_json               kind-specific immutable configuration
created_at
updated_at
```

Active card configuration should be treated as immutable. To materially change an answered/active
card, archive it and create a new card. This preserves exact consent wording without introducing card
revisions now.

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

The service validates the polymorphic subject reference. The timestamp index supports initial D1
spam/rate checks across all card kinds. A repeated ID with the same fingerprint is a replay; reuse
with different content is an idempotency conflict.

### Add `metadata_answer`

```text
id
organization_id
conversation_id
participant_id
flow_card_id
submission_id
kind
answer_json               non-sensitive discriminated answer
email_ciphertext          nullable, for provided email only
encryption_key_id         nullable
answered_at
```

The server validates answer kind, requiredness, option membership, selection limits, and text limits
against the flow-card configuration. SQLite should enforce basic enum, tenancy, FK, uniqueness, and
`json_valid` constraints; Zod/service validation owns kind-specific shapes.

Email must not be stored as plaintext JSON. Encryption, access, retention, deletion, and consent
policy must be settled before production email collection.

### Existing `vote`

Keep the immutable vote table and its participant/statement uniqueness, idempotency key, vote version,
and merge invalidation. A statement submission transaction creates the generic submission receipt,
inserts the vote, and increments `conversation.voteVersion`. The vote idempotency key can be the
submission ID.

## Persistence matrix

| Card kind          | Generic submission | Domain record     | Increment vote version |
| ------------------ | ------------------ | ----------------- | ---------------------- |
| Statement          | Yes                | `vote`            | Yes                    |
| Select             | Yes                | `metadata_answer` | No                     |
| Text input         | Yes                | `metadata_answer` | No                     |
| Email              | Yes                | `metadata_answer` | No                     |
| Consent            | Yes                | `metadata_answer` | No                     |
| Information `text` | Yes                | None              | No                     |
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

The client contract now uses `{ completed, target, available }`. The informational `text` and specific
`cluster-result` cards are implemented in the contracts, schemas, renderer, components, and component
playground. Every conversation state also carries a `clusterResult` snapshot with an explicit
`unavailable`, `processing`, `ready`, or `failed` status. A ready snapshot exposes only the
participant's frontend-safe cluster assignment and its source vote version—not raw participant data.

## Logging

Remote operations should enrich the existing request-wide evlog event with safe fields such as
conversation ID, subject/card kind, disposition, next-card kind, and vote version. Never log raw
answers, text responses, email addresses, consent content, cookies, or request bodies.

## Next implementation steps

1. Bind the web Worker to the separately deployed conversation-live Worker and add the authorized
   initial-query and WebSocket proxy integration.
2. Replace the temporary null/random projections with clustering publication and canonical
   participant-presence leases.
3. Add metadata-answer persistence and kind-specific server validation before enabling input flow
   cards in production conversations.
4. Add participant identity merge handling when an anonymous participant signs in.
5. Add clustering-driven selection behind the existing `StatementSelector` interface.
